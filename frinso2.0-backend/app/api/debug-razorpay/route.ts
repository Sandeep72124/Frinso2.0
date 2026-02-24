// app/api/debug-razorpay/route.ts
// Complete Razorpay credentials debugger

import { NextRequest, NextResponse } from 'next/server'
import Razorpay from 'razorpay'

export async function GET(req: NextRequest) {
  const keyId = process.env.RAZORPAY_KEY_ID
  const keySecret = process.env.RAZORPAY_KEY_SECRET

  // Basic checks
  const checks = {
    step1_keyId_exists: !!keyId,
    step2_keySecret_exists: !!keySecret,
    step3_keyId_preview: keyId ? `${keyId.substring(0, 12)}...${keyId.substring(keyId.length - 3)}` : 'MISSING',
    step4_keyId_starts_with_rzp: keyId?.startsWith('rzp_') || false,
    step5_keyId_is_live_mode: keyId?.startsWith('rzp_live_') || false,
    step6_keyId_length: keyId?.length || 0,
    step7_keySecret_length: keySecret?.length || 0,
    step8_keySecret_has_rzp_prefix: keySecret?.startsWith('rzp_') || false,
    step9_keySecret_preview: keySecret ? `${keySecret.substring(0, 5)}...${keySecret.substring(keySecret.length - 3)}` : 'MISSING',
  }

  // Test actual Razorpay authentication
  let authTest: any = {
    status: 'NOT_TESTED',
    error: null
  }

  if (keyId && keySecret) {
    try {
      console.log('🔐 Testing Razorpay authentication...')
      console.log('Key ID:', keyId)
      console.log('Key Secret (first 5 chars):', keySecret.substring(0, 5) + '...')

      const razorpay = new Razorpay({
        key_id: keyId,
        key_secret: keySecret,
      })

      // Try to create a test order (smallest possible amount)
      const testOrder = await razorpay.orders.create({
        amount: 100, // ₹1 = 100 paise
        currency: 'INR',
        receipt: `test_${Date.now()}`,
        notes: {
          test: 'authentication_check'
        }
      })

      authTest = {
        status: 'SUCCESS ✅',
        message: 'Razorpay authentication successful!',
        testOrderId: testOrder.id,
        testOrderAmount: testOrder.amount,
        testOrderCurrency: testOrder.currency
      }

      console.log('✅ Razorpay authentication SUCCESS!')
      console.log('Test order created:', testOrder.id)

    } catch (error: any) {
      authTest = {
        status: 'FAILED ❌',
        error_code: error?.error?.code,
        error_description: error?.error?.description,
        error_statusCode: error?.statusCode,
        full_error: JSON.stringify(error, null, 2)
      }

      console.error('❌ Razorpay authentication FAILED')
      console.error('Error:', error)
    }
  }

  // Detailed diagnosis
  const diagnosis: string[] = []

  if (!keyId) {
    diagnosis.push('❌ RAZORPAY_KEY_ID is missing from .env file')
  } else if (!keyId.startsWith('rzp_')) {
    diagnosis.push('❌ RAZORPAY_KEY_ID should start with "rzp_test_" or "rzp_live_"')
  } else if (!keyId.startsWith('rzp_live_')) {
    diagnosis.push('⚠️ You are using TEST MODE keys. Switch to LIVE MODE keys if you want real payments.')
  } else {
    diagnosis.push('✅ RAZORPAY_KEY_ID format looks correct (Live Mode)')
  }

  if (!keySecret) {
    diagnosis.push('❌ RAZORPAY_KEY_SECRET is missing from .env file')
  } else if (keySecret.startsWith('rzp_')) {
    diagnosis.push('❌ CRITICAL ERROR: RAZORPAY_KEY_SECRET should NOT start with "rzp_". Remove the "rzp_live_" or "rzp_test_" prefix from the secret!')
  } else if (keySecret.length < 20) {
    diagnosis.push('⚠️ RAZORPAY_KEY_SECRET seems too short. Make sure you copied the complete secret.')
  } else {
    diagnosis.push('✅ RAZORPAY_KEY_SECRET format looks correct')
  }

  if (authTest.status === 'FAILED ❌') {
    diagnosis.push('')
    diagnosis.push('🔥 AUTHENTICATION FAILED!')
    diagnosis.push('Possible reasons:')
    diagnosis.push('1. Key ID or Key Secret is incorrect')
    diagnosis.push('2. Keys are not from the same mode (mixing test & live)')
    diagnosis.push('3. Keys are expired or regenerated on dashboard')
    diagnosis.push('4. Razorpay account is not activated for live mode')
    diagnosis.push('5. KYC not completed (required for live mode)')
    diagnosis.push('')
    diagnosis.push('SOLUTION: Go to Razorpay Dashboard and regenerate keys:')
    diagnosis.push('1. Login: https://dashboard.razorpay.com')
    diagnosis.push('2. Switch to LIVE MODE (top-left toggle)')
    diagnosis.push('3. Go to: Settings → API Keys')
    diagnosis.push('4. Click "Regenerate Key"')
    diagnosis.push('5. Copy BOTH keys immediately')
    diagnosis.push('6. Update .env file')
    diagnosis.push('7. Restart server')
  }

  // Recommendations
  const recommendations: string[] = []

  if (authTest.status === 'SUCCESS ✅') {
    recommendations.push('✅ Everything looks good! Your Razorpay credentials are working.')
    recommendations.push('You can now create subscriptions and accept payments.')
  } else {
    recommendations.push('❌ Fix the issues mentioned in diagnosis section')
    recommendations.push('Then restart your server and test again')
  }

  return NextResponse.json({
    summary: {
      credentials_configured: checks.step1_keyId_exists && checks.step2_keySecret_exists,
      authentication_status: authTest.status,
      mode: checks.step5_keyId_is_live_mode ? 'LIVE MODE 🔴' : 'TEST MODE 🧪'
    },
    detailed_checks: checks,
    authentication_test: authTest,
    diagnosis,
    recommendations,
    next_steps: [
      '1. Review diagnosis section',
      '2. Fix any issues found',
      '3. Restart server: npm run dev',
      '4. Test again: /api/debug-razorpay',
      '5. Try creating order: /api/subscriptions/create-order'
    ]
  }, {
    headers: {
      'Content-Type': 'application/json',
    }
  })
}