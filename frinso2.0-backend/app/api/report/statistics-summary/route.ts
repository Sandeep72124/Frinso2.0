// ==========================================
// STATISTICS SUMMARY REPORT API
// With Operator Support (Addition, Subtraction, Multiplication, Division)
// File: app/api/report/statistics-summary/route.ts
// ==========================================

import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import ExcelJS from "exceljs";

// ==========================================
// TYPES
// ==========================================
interface ReportRow {
  id: number;
  deviceIds: number[];
  sensorNames: string[];
  periodicity: string;
  operator: string; // Addition, Subtraction, Multiplication, Division
}

interface DataRecord {
  rowIndex: number;
  period: string;
  deviceId: number;
  deviceName: string;
  sensorName: string;
  periodicity: string;
  operator: string;
  minValue: number;
  maxValue: number;
  avgValue: number;
  consumption: number;
  calculatedValue: number; // Result after applying operator
  unit: string;
  recordCount: number;
}

// ==========================================
// CORS HEADERS
// ==========================================
const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET,POST,OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization",
};

export async function OPTIONS() {
  return new NextResponse(null, { headers: corsHeaders });
}

// ==========================================
// GET PERIOD KEY
// ==========================================
function getPeriodKey(timestamp: Date, periodicity: string): string {
  const year = timestamp.getFullYear();
  const month = String(timestamp.getMonth() + 1).padStart(2, "0");
  const day = String(timestamp.getDate()).padStart(2, "0");
  const hour = String(timestamp.getHours()).padStart(2, "0");

  switch (periodicity) {
    case "Hourly":
      return `${year}-${month}-${day} ${hour}:00`;
    case "Daily":
      return `${year}-${month}-${day}`;
    case "Weekly":
      const weekStart = new Date(timestamp);
      weekStart.setDate(timestamp.getDate() - timestamp.getDay());
      return `Week of ${weekStart.getFullYear()}-${String(weekStart.getMonth() + 1).padStart(2, "0")}-${String(weekStart.getDate()).padStart(2, "0")}`;
    case "Monthly":
      return `${year}-${month}`;
    default:
      return `${year}-${month}-${day}`;
  }
}

// ==========================================
// APPLY OPERATOR
// ==========================================
function applyOperator(values: number[], operator: string): number {
  if (values.length === 0) return 0;

  switch (operator) {
    case "Addition":
      return values.reduce((acc, val) => acc + val, 0);

    case "Subtraction":
      // First value minus all others
      return values.reduce((acc, val, idx) => (idx === 0 ? val : acc - val), 0);

    case "Multiplication":
      return values.reduce((acc, val) => acc * val, 1);

    case "Division":
      // First value divided by all others (avoid division by zero)
      return values.reduce((acc, val, idx) => {
        if (idx === 0) return val;
        return val !== 0 ? acc / val : acc;
      }, 0);

    default:
      return values.reduce((acc, val) => acc + val, 0);
  }
}

// ==========================================
// GET OPERATOR SYMBOL
// ==========================================
function getOperatorSymbol(operator: string): string {
  switch (operator) {
    case "Addition":
      return "+";
    case "Subtraction":
      return "−";
    case "Multiplication":
      return "×";
    case "Division":
      return "÷";
    default:
      return "+";
  }
}

// ==========================================
// PROCESS ROW DATA
// ==========================================
function processRowData(
  rawData: any[],
  rowIndex: number,
  periodicity: string,
  sensorNames: string[],
  operator: string,
  deviceName: string,
  deviceId: number,
  sensorUnitMap: Map<string, string>
): DataRecord[] {
  const records: DataRecord[] = [];

  for (const sensorName of sensorNames) {
    // Group by period
    const periodMap = new Map<string, number[]>();

    for (const record of rawData) {
      const rawPayload = record.rawPayload || {};
      let value: number | null = null;

      // Extract value
      if (rawPayload.Int_val && rawPayload.Int_val[sensorName] !== undefined) {
        value = parseFloat(rawPayload.Int_val[sensorName]);
      } else if (rawPayload.intVal && rawPayload.intVal[sensorName] !== undefined) {
        value = parseFloat(rawPayload.intVal[sensorName]);
      }

      if (value === null || isNaN(value)) continue;

      const timestamp = new Date(record.timestamp);
      const periodKey = getPeriodKey(timestamp, periodicity);

      if (!periodMap.has(periodKey)) {
        periodMap.set(periodKey, []);
      }
      periodMap.get(periodKey)!.push(value);
    }

    // Calculate stats for each period
    for (const [period, values] of periodMap) {
      if (values.length === 0) continue;

      const minValue = Math.min(...values);
      const maxValue = Math.max(...values);
      const avgValue = values.reduce((a, b) => a + b, 0) / values.length;
      const consumption = maxValue - minValue;

      // Apply operator to all values in this period
      const calculatedValue = applyOperator(values, operator);

      records.push({
        rowIndex,
        period,
        deviceId,
        deviceName,
        sensorName,
        periodicity,
        operator,
        minValue: parseFloat(minValue.toFixed(2)),
        maxValue: parseFloat(maxValue.toFixed(2)),
        avgValue: parseFloat(avgValue.toFixed(2)),
        consumption: parseFloat(Math.abs(consumption).toFixed(2)),
        calculatedValue: parseFloat(calculatedValue.toFixed(2)),
        unit: sensorUnitMap.get(sensorName) || "",
        recordCount: values.length,
      });
    }
  }

  return records;
}

// ==========================================
// GENERATE EXCEL
// ==========================================
async function generateStatisticsExcel(
  reportHeader: string,
  allRecords: DataRecord[],
  dateRange: { start: string; end: string },
  rows: ReportRow[],
  deviceMap: Map<number, string>
): Promise<Buffer> {
  const workbook = new ExcelJS.Workbook();

  // Styles
  const headerFill: ExcelJS.Fill = {
    type: "pattern",
    pattern: "solid",
    fgColor: { argb: "FF0891b2" },
  };

  const rowHeaderFill: ExcelJS.Fill = {
    type: "pattern",
    pattern: "solid",
    fgColor: { argb: "FF10b981" },
  };

  const operatorFill: ExcelJS.Fill = {
    type: "pattern",
    pattern: "solid",
    fgColor: { argb: "FFFEF3C7" },
  };

  const altRowFill: ExcelJS.Fill = {
    type: "pattern",
    pattern: "solid",
    fgColor: { argb: "FFF8FAFC" },
  };

  const headerFont: Partial<ExcelJS.Font> = { bold: true, color: { argb: "FFFFFFFF" }, size: 11 };
  const titleFont: Partial<ExcelJS.Font> = { bold: true, size: 14, color: { argb: "FF0891b2" } };

  const border: Partial<ExcelJS.Borders> = {
    top: { style: "thin", color: { argb: "FFE2E8F0" } },
    left: { style: "thin", color: { argb: "FFE2E8F0" } },
    bottom: { style: "thin", color: { argb: "FFE2E8F0" } },
    right: { style: "thin", color: { argb: "FFE2E8F0" } },
  };

  // ==========================================
  // SHEET 1: COMPLETE STATISTICS REPORT
  // ==========================================
  const mainSheet = workbook.addWorksheet("Statistics Report");
  let row = 1;

  // Title
  mainSheet.mergeCells(`A${row}:L${row}`);
  mainSheet.getCell(`A${row}`).value = reportHeader;
  mainSheet.getCell(`A${row}`).font = titleFont;
  mainSheet.getCell(`A${row}`).alignment = { horizontal: "center" };
  row += 2;

  // Report Info
  mainSheet.getCell(`A${row}`).value = "Report Type:";
  mainSheet.getCell(`A${row}`).font = { bold: true };
  mainSheet.getCell(`B${row}`).value = "Statistics Summary";
  row++;

  mainSheet.getCell(`A${row}`).value = "Report Duration:";
  mainSheet.getCell(`A${row}`).font = { bold: true };
  mainSheet.getCell(`B${row}`).value = `${new Date(dateRange.start).toLocaleString()} - ${new Date(dateRange.end).toLocaleString()}`;
  row++;

  mainSheet.getCell(`A${row}`).value = "Generated:";
  mainSheet.getCell(`A${row}`).font = { bold: true };
  mainSheet.getCell(`B${row}`).value = new Date().toLocaleString();
  row++;

  mainSheet.getCell(`A${row}`).value = "Total Configurations:";
  mainSheet.getCell(`A${row}`).font = { bold: true };
  mainSheet.getCell(`B${row}`).value = rows.length;
  row++;

  mainSheet.getCell(`A${row}`).value = "Total Data Points:";
  mainSheet.getCell(`A${row}`).font = { bold: true };
  mainSheet.getCell(`B${row}`).value = allRecords.length;
  row += 2;

  // Configuration Summary
  mainSheet.getCell(`A${row}`).value = "Configuration Summary:";
  mainSheet.getCell(`A${row}`).font = { bold: true, size: 12 };
  row++;

  for (let i = 0; i < rows.length; i++) {
    const config = rows[i];
    const configRecords = allRecords.filter((r) => r.rowIndex === i + 1);
    const deviceNames = config.deviceIds.map((id) => deviceMap.get(id) || `Device ${id}`).join(", ");
    const opSymbol = getOperatorSymbol(config.operator);

    mainSheet.getCell(`A${row}`).value = `Config ${i + 1}:`;
    mainSheet.getCell(`A${row}`).font = { bold: true };
    mainSheet.getCell(`B${row}`).value = `${deviceNames} | ${config.sensorNames.join(` ${opSymbol} `)} | ${config.operator} (${opSymbol}) | ${config.periodicity} | ${configRecords.length} records`;
    row++;
  }
  row += 2;

  // Table Headers
  const headers = [
    "CONFIG",
    "PERIOD",
    "DEVICE NAME",
    "SENSOR",
    "OPERATOR",
    "PERIODICITY",
    "MIN",
    "MAX",
    "AVG",
    "CONSUMPTION",
    "CALCULATED",
    "UNIT",
  ];

  let col = 1;
  for (const header of headers) {
    const cell = mainSheet.getCell(row, col);
    cell.value = header;
    cell.fill = headerFill;
    cell.font = headerFont;
    cell.alignment = { horizontal: "center", vertical: "middle" };
    cell.border = border;
    col++;
  }
  row++;

  // Sort records
  const sortedRecords = [...allRecords].sort((a, b) => {
    if (a.rowIndex !== b.rowIndex) return a.rowIndex - b.rowIndex;
    if (a.period !== b.period) return a.period.localeCompare(b.period);
    if (a.deviceName !== b.deviceName) return a.deviceName.localeCompare(b.deviceName);
    return a.sensorName.localeCompare(b.sensorName);
  });

  // Data Rows
  let currentConfig = 0;
  for (let i = 0; i < sortedRecords.length; i++) {
    const record = sortedRecords[i];
    col = 1;

    if (record.rowIndex !== currentConfig) {
      if (currentConfig !== 0) row++;
      currentConfig = record.rowIndex;
    }

    mainSheet.getCell(row, col++).value = record.rowIndex;
    mainSheet.getCell(row, col++).value = record.period;
    mainSheet.getCell(row, col++).value = record.deviceName;
    mainSheet.getCell(row, col++).value = record.sensorName;

    // Operator cell with special styling
    const opCell = mainSheet.getCell(row, col++);
    opCell.value = `${getOperatorSymbol(record.operator)} ${record.operator}`;
    opCell.fill = operatorFill;
    opCell.font = { bold: true, color: { argb: "FF92400E" } };

    mainSheet.getCell(row, col++).value = record.periodicity;
    mainSheet.getCell(row, col++).value = record.minValue;
    mainSheet.getCell(row, col++).value = record.maxValue;
    mainSheet.getCell(row, col++).value = record.avgValue;
    mainSheet.getCell(row, col++).value = record.consumption;

    // Calculated value with highlight
    const calcCell = mainSheet.getCell(row, col++);
    calcCell.value = record.calculatedValue;
    calcCell.font = { bold: true, color: { argb: "FF0891b2" } };

    mainSheet.getCell(row, col++).value = record.unit;

    // Apply borders and alternating colors
    for (let c = 1; c <= headers.length; c++) {
      mainSheet.getCell(row, c).border = border;
      mainSheet.getCell(row, c).alignment = { horizontal: c <= 6 ? "left" : "right" };

      if (i % 2 === 1 && c !== 5 && c !== 11) {
        mainSheet.getCell(row, c).fill = altRowFill;
      }
    }
    row++;
  }

  // Column widths
  mainSheet.getColumn(1).width = 10;
  mainSheet.getColumn(2).width = 22;
  mainSheet.getColumn(3).width = 22;
  mainSheet.getColumn(4).width = 16;
  mainSheet.getColumn(5).width = 18;
  mainSheet.getColumn(6).width = 12;
  mainSheet.getColumn(7).width = 12;
  mainSheet.getColumn(8).width = 12;
  mainSheet.getColumn(9).width = 12;
  mainSheet.getColumn(10).width = 14;
  mainSheet.getColumn(11).width = 14;
  mainSheet.getColumn(12).width = 10;

  // ==========================================
  // INDIVIDUAL SHEETS PER CONFIG
  // ==========================================
  for (let i = 0; i < rows.length; i++) {
    const config = rows[i];
    const configRecords = sortedRecords.filter((r) => r.rowIndex === i + 1);

    if (configRecords.length === 0) continue;

    const opSymbol = getOperatorSymbol(config.operator);
    const sheetName = `Config ${i + 1} (${opSymbol})`;
    const sheet = workbook.addWorksheet(sheetName);
    let sheetRow = 1;

    // Config Header
    sheet.mergeCells(`A${sheetRow}:J${sheetRow}`);
    sheet.getCell(`A${sheetRow}`).value = `Configuration ${i + 1} - ${config.operator} (${opSymbol})`;
    sheet.getCell(`A${sheetRow}`).font = titleFont;
    sheetRow += 2;

    // Config Details
    const deviceNames = config.deviceIds.map((id) => deviceMap.get(id) || `Device ${id}`);

    sheet.getCell(`A${sheetRow}`).value = "Devices:";
    sheet.getCell(`A${sheetRow}`).font = { bold: true };
    sheet.getCell(`B${sheetRow}`).value = deviceNames.join(", ");
    sheetRow++;

    sheet.getCell(`A${sheetRow}`).value = "Sensors:";
    sheet.getCell(`A${sheetRow}`).font = { bold: true };
    sheet.getCell(`B${sheetRow}`).value = config.sensorNames.join(` ${opSymbol} `);
    sheetRow++;

    sheet.getCell(`A${sheetRow}`).value = "Operator:";
    sheet.getCell(`A${sheetRow}`).font = { bold: true };
    sheet.getCell(`B${sheetRow}`).value = `${config.operator} (${opSymbol})`;
    sheet.getCell(`B${sheetRow}`).fill = operatorFill;
    sheetRow++;

    sheet.getCell(`A${sheetRow}`).value = "Periodicity:";
    sheet.getCell(`A${sheetRow}`).font = { bold: true };
    sheet.getCell(`B${sheetRow}`).value = config.periodicity;
    sheetRow++;

    sheet.getCell(`A${sheetRow}`).value = "Data Points:";
    sheet.getCell(`A${sheetRow}`).font = { bold: true };
    sheet.getCell(`B${sheetRow}`).value = configRecords.length;
    sheetRow += 2;

    // Table Headers
    const configHeaders = ["PERIOD", "DEVICE", "SENSOR", "MIN", "MAX", "AVG", "CONSUMPTION", `RESULT (${opSymbol})`, "UNIT"];
    col = 1;
    for (const header of configHeaders) {
      const cell = sheet.getCell(sheetRow, col);
      cell.value = header;
      cell.fill = rowHeaderFill;
      cell.font = headerFont;
      cell.alignment = { horizontal: "center", vertical: "middle" };
      cell.border = border;
      col++;
    }
    sheetRow++;

    // Data
    for (let j = 0; j < configRecords.length; j++) {
      const record = configRecords[j];
      col = 1;

      sheet.getCell(sheetRow, col++).value = record.period;
      sheet.getCell(sheetRow, col++).value = record.deviceName;
      sheet.getCell(sheetRow, col++).value = record.sensorName;
      sheet.getCell(sheetRow, col++).value = record.minValue;
      sheet.getCell(sheetRow, col++).value = record.maxValue;
      sheet.getCell(sheetRow, col++).value = record.avgValue;
      sheet.getCell(sheetRow, col++).value = record.consumption;

      const calcCell = sheet.getCell(sheetRow, col++);
      calcCell.value = record.calculatedValue;
      calcCell.font = { bold: true, color: { argb: "FF0891b2" } };

      sheet.getCell(sheetRow, col++).value = record.unit;

      for (let c = 1; c <= configHeaders.length; c++) {
        sheet.getCell(sheetRow, c).border = border;
        if (j % 2 === 1) {
          sheet.getCell(sheetRow, c).fill = altRowFill;
        }
      }
      sheetRow++;
    }

    // Column widths
    sheet.getColumn(1).width = 22;
    sheet.getColumn(2).width = 22;
    sheet.getColumn(3).width = 16;
    sheet.getColumn(4).width = 12;
    sheet.getColumn(5).width = 12;
    sheet.getColumn(6).width = 12;
    sheet.getColumn(7).width = 14;
    sheet.getColumn(8).width = 16;
    sheet.getColumn(9).width = 10;
  }

  const uint8Array = await workbook.xlsx.writeBuffer();
  return Buffer.from(uint8Array);
}

// ==========================================
// POST - MAIN HANDLER
// ==========================================
export async function POST(req: NextRequest) {
  try {
    const user = await getCurrentUser();

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401, headers: corsHeaders });
    }

    const body = await req.json();
    const { reportHeader, reportFormat, method, startDate, endDate, reportDay, reportTime, email, rows } = body;

    console.log("📊 Statistics Summary Request:", {
      reportHeader,
      method,
      rowCount: rows?.length,
    });

    // Validation
    if (!reportHeader || !reportFormat || !method) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400, headers: corsHeaders });
    }

    if (!rows || rows.length === 0) {
      return NextResponse.json({ error: "No data configurations provided" }, { status: 400, headers: corsHeaders });
    }

    // Validate operator in each row
    for (let i = 0; i < rows.length; i++) {
      if (!rows[i].operator) {
        return NextResponse.json({ error: `Row ${i + 1}: Operator is required` }, { status: 400, headers: corsHeaders });
      }
    }

    if (method === "Manual" && (!startDate || !endDate)) {
      return NextResponse.json({ error: "Start and end dates required" }, { status: 400, headers: corsHeaders });
    }

    if (method === "Auto-Generated" && (!reportDay || !reportTime || !email)) {
      return NextResponse.json({ error: "Day, time, and email required for scheduled reports" }, { status: 400, headers: corsHeaders });
    }

    // ==========================================
    // MANUAL REPORT - GENERATE NOW
    // ==========================================
    if (method === "Manual") {
      const startISO = new Date(startDate);
      const endISO = new Date(endDate);

      const allRecords: DataRecord[] = [];
      const sensorUnitMap = new Map<string, string>();
      const deviceMap = new Map<number, string>();

      // Collect all unique device IDs
      const allDeviceIds = new Set<number>();
      rows.forEach((row: ReportRow) => {
        row.deviceIds.forEach((id) => allDeviceIds.add(id));
      });

      // Fetch all devices
      const devices = await prisma.deviceProvision.findMany({
        where: { id: { in: Array.from(allDeviceIds) } },
        include: {
          template: {
            select: {
              templateSensors: {
                select: { tagName: true, unit: true },
              },
            },
          },
        },
      });

      // Build maps
      devices.forEach((device) => {
        deviceMap.set(device.id, device.deviceAlias || device.deviceName);
        device.template?.templateSensors?.forEach((sensor) => {
          if (!sensorUnitMap.has(sensor.tagName)) {
            sensorUnitMap.set(sensor.tagName, sensor.unit || "");
          }
        });
      });

      console.log(`📊 Found ${devices.length} devices`);

      // Process each row configuration
      for (let rowIndex = 0; rowIndex < rows.length; rowIndex++) {
        const config: ReportRow = rows[rowIndex];
        console.log(`\n📊 Processing Row ${rowIndex + 1}:`, {
          devices: config.deviceIds.length,
          sensors: config.sensorNames,
          operator: config.operator,
          periodicity: config.periodicity,
        });

        // For each device in this config
        for (const deviceId of config.deviceIds) {
          const device = devices.find((d) => d.id === deviceId);
          if (!device) continue;

          // Fetch device data
          const deviceData = await prisma.deviceData.findMany({
            where: {
              deviceId: device.id,
              timestamp: { gte: startISO, lte: endISO },
            },
            select: {
              timestamp: true,
              rawPayload: true,
            },
            orderBy: { timestamp: "asc" },
          });

          console.log(`  📊 Device "${device.deviceAlias || device.deviceName}": ${deviceData.length} records`);

          if (deviceData.length === 0) continue;

          // Process data with operator
          const deviceRecords = processRowData(
            deviceData,
            rowIndex + 1,
            config.periodicity,
            config.sensorNames,
            config.operator,
            device.deviceAlias || device.deviceName,
            device.id,
            sensorUnitMap
          );

          allRecords.push(...deviceRecords);
          console.log(`  ✅ Generated ${deviceRecords.length} records with ${config.operator} operator`);
        }
      }

      console.log(`\n✅ Total records: ${allRecords.length}`);

      if (allRecords.length === 0) {
        return NextResponse.json(
          { error: "No data found for the selected configurations" },
          { status: 404, headers: corsHeaders }
        );
      }

      // Generate Excel
      const buffer = await generateStatisticsExcel(
        reportHeader,
        allRecords,
        { start: startDate, end: endDate },
        rows,
        deviceMap
      );

      return new NextResponse(new Uint8Array(buffer), {
        headers: {
          ...corsHeaders,
          "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
          "Content-Disposition": `attachment; filename="${reportHeader.replace(/[^a-zA-Z0-9]/g, "_")}_Statistics_${new Date().toISOString().split("T")[0]}.xlsx"`,
        },
      });
    }

    // ==========================================
    // AUTO-GENERATED REPORT - SCHEDULE
    // ==========================================
    if (method === "Auto-Generated") {
      const configData = {
        rows: rows,
        reportType: "statistics-summary",
      };

      const schedule = await prisma.reportSchedule.create({
        data: {
          reportHeader,
          reportFormat,
          reportDay,
          reportTime,
          email,
          deviceIds: JSON.stringify(configData),
          isActive: true,
        },
      });

      console.log(`✅ Statistics report scheduled: ID ${schedule.id}`);

      return NextResponse.json(
        {
          success: true,
          message: `Report scheduled for ${reportDay} at ${reportTime}`,
          scheduleId: schedule.id,
        },
        { headers: corsHeaders }
      );
    }

    return NextResponse.json({ error: "Invalid method" }, { status: 400, headers: corsHeaders });
  } catch (err) {
    console.error("❌ Error:", err);
    return NextResponse.json(
      { error: "Failed to process request", details: err instanceof Error ? err.message : "Unknown error" },
      { status: 500, headers: corsHeaders }
    );
  }
}