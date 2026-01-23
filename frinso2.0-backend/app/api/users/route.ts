import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import bcrypt from 'bcryptjs'


/* ================= CORS ================= */
const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET,POST,PUT,OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
}

export async function OPTIONS() {
  return NextResponse.json({}, { headers: corsHeaders })
}

/* ================= PASSWORD HASHING ================= */
async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 10)
}


/* ================= VALIDATION FUNCTIONS ================= */
function validateEmail(email: string): boolean {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
  return emailRegex.test(email)
}

function validatePassword(password: string): boolean {
  const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,}$/
  return passwordRegex.test(password)
}

function validateContactNumber(contact: string): boolean {
  const contactRegex = /^[0-9]{10,}$/
  return contactRegex.test(contact)
}

/* ================= GET (LIST USERS / GET PROFILE / GET SETTINGS) ================= */
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url)
    const action = searchParams.get('action')
    const userId = searchParams.get('userId') || '1'

    // ✅ GET PROFILE
    if (action === 'profile') {
      const user = await prisma.appUser.findUnique({
        where: { id: parseInt(userId) },
        select: {
          id: true,
          name: true,
          email: true,
          phone: true,
          address: true,
          city: true,
          state: true,
          country: true,
          zipCode: true,
          role: true,
          department: true,
          designation: true,
          profileImage: true,
          createdAt: true,
          contactNumber: true,
        },
      })

      if (!user) {
        return NextResponse.json(
          { error: 'User not found' },
          { status: 404, headers: corsHeaders }
        )
      }

      return NextResponse.json(
        {
          success: true,
          user: {
            id: user.id,
            name: user.name,
            email: user.email,
            phone: user.phone || '',
            address: user.address || '',
            city: user.city || '',
            state: user.state || '',
            country: user.country || '',
            zipCode: user.zipCode || '',
            role: user.role,
            department: user.department || '',
            designation: user.designation || '',
            profileImage: user.profileImage || '',
            createdAt: user.createdAt.toISOString(),
            lastLogin: new Date().toISOString(),
          },
        },
        { headers: corsHeaders }
      )
    }

    // ✅ GET SETTINGS
    if (action === 'settings') {
      const userSettings = await prisma.userSettings.findUnique({
        where: { userId: parseInt(userId) },
      })

      // Return default settings if not found
      if (!userSettings) {
        return NextResponse.json(
          {
            success: true,
            message: 'Default settings returned',
            settings: {
              userId: parseInt(userId),
              theme: 'light',
              language: 'en',
              emailNotifications: true,
              pushNotifications: true,
              subscriptionAlerts: true,
              deviceAlerts: true,
              weeklyDigest: false,
              twoFactorAuth: true,
              sessionTimeout: '30',
              rememberDevice: true,
              loginAlerts: true,
              autoSave: true,
              compactMode: false,
              showTooltips: true,
              soundEnabled: true,
              analyticsTracking: true,
              crashReports: true,
            },
          },
          { headers: corsHeaders }
        )
      }

      return NextResponse.json(
        {
          success: true,
          settings: {
            userId: userSettings.userId,
            theme: userSettings.theme || 'light',
            language: userSettings.language || 'en',
            emailNotifications: userSettings.emailNotifications ?? true,
            pushNotifications: userSettings.pushNotifications ?? true,
            subscriptionAlerts: userSettings.subscriptionAlerts ?? true,
            deviceAlerts: userSettings.deviceAlerts ?? true,
            weeklyDigest: userSettings.weeklyDigest ?? false,
            twoFactorAuth: userSettings.twoFactorAuth ?? true,
            sessionTimeout: userSettings.sessionTimeout || '30',
            rememberDevice: userSettings.rememberDevice ?? true,
            loginAlerts: userSettings.loginAlerts ?? true,
            autoSave: userSettings.autoSave ?? true,
            compactMode: userSettings.compactMode ?? false,
            showTooltips: userSettings.showTooltips ?? true,
            soundEnabled: userSettings.soundEnabled ?? true,
            analyticsTracking: userSettings.analyticsTracking ?? true,
            crashReports: userSettings.crashReports ?? true,
          },
        },
        { headers: corsHeaders }
      )
    }

    // ✅ DEFAULT: LIST ALL USERS
    const users = await prisma.appUser.findMany({
      include: {
        organization: { select: { name: true } },
        vendor: { select: { name: true } },
      },
      orderBy: { createdAt: 'desc' },
    })

    return NextResponse.json(
      {
        users: users.map((u) => ({
          id: u.id,
          name: u.name,
          email: u.email,
          contactNumber: u.contactNumber,
          role: u.role,
          isActive: u.isActive,
          organizationId: u.organizationId,
          organizationName: u.organization?.name || null,
          vendorId: u.vendorId,
          vendorName: u.vendor?.name || null,
        })),
      },
      { headers: corsHeaders }
    )
  } catch (err) {
    console.error('GET users error:', err)
    return NextResponse.json(
      { error: 'Failed to fetch users' },
      { status: 500, headers: corsHeaders }
    )
  }
}

/* ================= POST (CREATE USER) ================= */
export async function POST(req: Request) {
  try {
    const body = await req.json()

    const {
      name,
      email,
      password,
      role,
      contactNumber,
      organizationId,
      vendorId,
      allowedToCreateRoles,
    } = body

    /* ================= VALIDATION ================= */

    // Required fields validation
    if (!name || !email || !password || !role || !contactNumber) {
      return NextResponse.json(
        { error: 'Missing required fields (name, email, password, role, contactNumber)' },
        { status: 400, headers: corsHeaders }
      )
    }

    // Name validation
    if (typeof name !== 'string' || name.trim().length < 2) {
      return NextResponse.json(
        { error: 'Name must be at least 2 characters' },
        { status: 400, headers: corsHeaders }
      )
    }

    // Email validation
    if (!validateEmail(email.trim().toLowerCase())) {
      return NextResponse.json(
        { error: 'Invalid email format' },
        { status: 400, headers: corsHeaders }
      )
    }

    // Check email uniqueness
    const existingUser = await prisma.appUser.findUnique({
      where: { email: email.trim().toLowerCase() },
    })

    if (existingUser) {
      return NextResponse.json(
        { error: 'Email already exists in the system' },
        { status: 409, headers: corsHeaders }
      )
    }

    // Password validation
    if (!validatePassword(password)) {
      return NextResponse.json(
        {
          error:
            'Password must be at least 8 characters with uppercase, lowercase, and number',
        },
        { status: 400, headers: corsHeaders }
      )
    }

    // Contact validation
    if (!validateContactNumber(contactNumber.trim())) {
      return NextResponse.json(
        { error: 'Contact number must be numeric and at least 10 digits' },
        { status: 400, headers: corsHeaders }
      )
    }

    /* ================= RELATIONSHIP VALIDATION ================= */

    // Validate organization exists (if provided)
    if (organizationId) {
      const orgExists = await prisma.organization.findUnique({
        where: { id: Number(organizationId) },
      })

      if (!orgExists) {
        return NextResponse.json(
          { error: 'Organization not found' },
          { status: 404, headers: corsHeaders }
        )
      }

      // Validate vendor exists (if both organization and vendor provided)
      if (vendorId) {
        const vendorExists = await prisma.vendor.findUnique({
          where: { id: Number(vendorId) },
        })

        if (!vendorExists) {
          return NextResponse.json(
            { error: 'Vendor not found' },
            { status: 404, headers: corsHeaders }
          )
        }

        // Verify vendor belongs to the selected organization
        if (vendorExists.organizationId !== Number(organizationId)) {
          return NextResponse.json(
            { error: 'Vendor does not belong to the selected organization' },
            { status: 400, headers: corsHeaders }
          )
        }
      }
    }

    // Hash password
   const hashedPassword = await hashPassword(password)


    /* ================= CREATE USER ================= */

    const user = await prisma.appUser.create({
      data: {
        name: name.trim(),
        email: email.trim().toLowerCase(),
        password: hashedPassword,
        role,
        contactNumber: contactNumber.trim(),
        organizationId: organizationId ? Number(organizationId) : null,
        vendorId: vendorId ? Number(vendorId) : null,
        allowedRoles: Array.isArray(allowedToCreateRoles) ? allowedToCreateRoles : [],
        isActive: true,
      },
      include: {
        organization: { select: { name: true } },
        vendor: { select: { name: true } },
      },
    })

    return NextResponse.json(
      {
        success: true,
        message: 'User created successfully. Credentials are now active for login.',
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          contactNumber: user.contactNumber,
          role: user.role,
          isActive: user.isActive,
          organizationId: user.organizationId,
          organizationName: user.organization?.name || null,
          vendorId: user.vendorId,
          vendorName: user.vendor?.name || null,
        },
      },
      { status: 201, headers: corsHeaders }
    )
  } catch (err: any) {
    console.error('POST users error:', err)

    // Handle specific Prisma errors
    if (err.code === 'P2002') {
      return NextResponse.json(
        { error: 'Email already exists in the system' },
        { status: 409, headers: corsHeaders }
      )
    }

    return NextResponse.json(
      { error: err.message || 'Failed to create user' },
      { status: 500, headers: corsHeaders }
    )
  }
}

/* ================= PUT (UPDATE PROFILE / UPDATE SETTINGS) ================= */
export async function PUT(request: Request) {
  try {
    const body = await request.json()
    const { action, userId = 1 } = body

    // ✅ UPDATE PROFILE
    if (action === 'profile') {
      const {
        name,
        email,
        phone,
        address,
        city,
        state,
        country,
        zipCode,
        department,
        designation,
        profileImage,
      } = body

      // Validation
      if (!name || !email) {
        return NextResponse.json(
          { error: 'Name and email are required' },
          { status: 400, headers: corsHeaders }
        )
      }

      // Check if user exists
      const userExists = await prisma.appUser.findUnique({
        where: { id: parseInt(userId) },
      })

      if (!userExists) {
        return NextResponse.json(
          { error: 'User not found' },
          { status: 404, headers: corsHeaders }
        )
      }

      // Update profile
      const updatedUser = await prisma.appUser.update({
        where: { id: parseInt(userId) },
        data: {
          name,
          email,
          phone: phone || null,
          address: address || null,
          city: city || null,
          state: state || null,
          country: country || null,
          zipCode: zipCode || null,
          department: department || null,
          designation: designation || null,
          profileImage: profileImage || null,
        },
        select: {
          id: true,
          name: true,
          email: true,
          phone: true,
          address: true,
          city: true,
          state: true,
          country: true,
          zipCode: true,
          role: true,
          department: true,
          designation: true,
          profileImage: true,
          createdAt: true,
        },
      })

      return NextResponse.json(
        {
          success: true,
          message: '✓ Profile updated successfully!',
          user: {
            id: updatedUser.id,
            name: updatedUser.name,
            email: updatedUser.email,
            phone: updatedUser.phone || '',
            address: updatedUser.address || '',
            city: updatedUser.city || '',
            state: updatedUser.state || '',
            country: updatedUser.country || '',
            zipCode: updatedUser.zipCode || '',
            role: updatedUser.role,
            department: updatedUser.department || '',
            designation: updatedUser.designation || '',
            profileImage: updatedUser.profileImage || '',
            createdAt: updatedUser.createdAt.toISOString(),
          },
        },
        { headers: corsHeaders }
      )
    }

    // ✅ UPDATE SETTINGS
    if (action === 'settings') {
      const {
        theme,
        language,
        emailNotifications,
        pushNotifications,
        subscriptionAlerts,
        deviceAlerts,
        weeklyDigest,
        twoFactorAuth,
        sessionTimeout,
        rememberDevice,
        loginAlerts,
        autoSave,
        compactMode,
        showTooltips,
        soundEnabled,
        analyticsTracking,
        crashReports,
      } = body

      // Check if user exists
      const userExists = await prisma.appUser.findUnique({
        where: { id: parseInt(userId) },
      })

      if (!userExists) {
        return NextResponse.json(
          { error: 'User not found' },
          { status: 404, headers: corsHeaders }
        )
      }

      // Upsert settings
      const updatedSettings = await prisma.userSettings.upsert({
        where: { userId: parseInt(userId) },
        update: {
          theme: theme || 'light',
          language: language || 'en',
          emailNotifications: emailNotifications ?? true,
          pushNotifications: pushNotifications ?? true,
          subscriptionAlerts: subscriptionAlerts ?? true,
          deviceAlerts: deviceAlerts ?? true,
          weeklyDigest: weeklyDigest ?? false,
          twoFactorAuth: twoFactorAuth ?? true,
          sessionTimeout: sessionTimeout || '30',
          rememberDevice: rememberDevice ?? true,
          loginAlerts: loginAlerts ?? true,
          autoSave: autoSave ?? true,
          compactMode: compactMode ?? false,
          showTooltips: showTooltips ?? true,
          soundEnabled: soundEnabled ?? true,
          analyticsTracking: analyticsTracking ?? true,
          crashReports: crashReports ?? true,
          updatedAt: new Date(),
        },
        create: {
          userId: parseInt(userId),
          theme: theme || 'light',
          language: language || 'en',
          emailNotifications: emailNotifications ?? true,
          pushNotifications: pushNotifications ?? true,
          subscriptionAlerts: subscriptionAlerts ?? true,
          deviceAlerts: deviceAlerts ?? true,
          weeklyDigest: weeklyDigest ?? false,
          twoFactorAuth: twoFactorAuth ?? true,
          sessionTimeout: sessionTimeout || '30',
          rememberDevice: rememberDevice ?? true,
          loginAlerts: loginAlerts ?? true,
          autoSave: autoSave ?? true,
          compactMode: compactMode ?? false,
          showTooltips: showTooltips ?? true,
          soundEnabled: soundEnabled ?? true,
          analyticsTracking: analyticsTracking ?? true,
          crashReports: crashReports ?? true,
        },
      })

      return NextResponse.json(
        {
          success: true,
          message: '✓ Settings updated successfully!',
          settings: {
            userId: updatedSettings.userId,
            theme: updatedSettings.theme,
            language: updatedSettings.language,
            emailNotifications: updatedSettings.emailNotifications,
            pushNotifications: updatedSettings.pushNotifications,
            subscriptionAlerts: updatedSettings.subscriptionAlerts,
            deviceAlerts: updatedSettings.deviceAlerts,
            weeklyDigest: updatedSettings.weeklyDigest,
            twoFactorAuth: updatedSettings.twoFactorAuth,
            sessionTimeout: updatedSettings.sessionTimeout,
            rememberDevice: updatedSettings.rememberDevice,
            loginAlerts: updatedSettings.loginAlerts,
            autoSave: updatedSettings.autoSave,
            compactMode: updatedSettings.compactMode,
            showTooltips: updatedSettings.showTooltips,
            soundEnabled: updatedSettings.soundEnabled,
            analyticsTracking: updatedSettings.analyticsTracking,
            crashReports: updatedSettings.crashReports,
            updatedAt: updatedSettings.updatedAt.toISOString(),
          },
        },
        { headers: corsHeaders }
      )
    }

    return NextResponse.json(
      { error: 'Invalid action. Use "profile" or "settings"' },
      { status: 400, headers: corsHeaders }
    )
  } catch (error) {
    console.error('PUT users error:', error)
    return NextResponse.json(
      { error: 'Failed to update', details: String(error) },
      { status: 500, headers: corsHeaders }
    )
  }
}