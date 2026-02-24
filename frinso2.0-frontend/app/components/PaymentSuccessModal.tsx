'use client'

import React from 'react'

interface PaymentSuccessModalProps {
  data: {
    subscription: {
      id: number
      subscriptionNumber: string
      amount: number
      startDate: string
      endDate: string
      planName?: string
      status: string
      paymentStatus: string
    }
    receipt: {
      transactionId: string
      orderId: string
      paymentDate: string
      customerName: string
      customerEmail: string
      amount: number
    }
    message: string
  }
  onClose: () => void
}

export default function PaymentSuccessModal({ data, onClose }: PaymentSuccessModalProps) {
  const downloadReceipt = () => {
    const receipt = `
╔════════════════════════════════════════════╗
║       FRINSO IOT - PAYMENT RECEIPT         ║
╚════════════════════════════════════════════╝

Transaction Details:
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
Transaction ID: ${data.receipt.transactionId}
Order ID: ${data.receipt.orderId}
Payment Date: ${new Date(data.receipt.paymentDate).toLocaleString('en-IN')}

Customer Information:
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
Name: ${data.receipt.customerName}
Email: ${data.receipt.customerEmail}

Subscription Details:
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
Plan Name: ${data.subscription.planName || 'N/A'}
Subscription Number: ${data.subscription.subscriptionNumber}
Amount Paid: ₹${data.subscription.amount.toLocaleString('en-IN')}
Validity Period:
  From: ${new Date(data.subscription.startDate).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}
  Till: ${new Date(data.subscription.endDate).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}

Payment Status: ✅ PAID

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
Thank you for choosing Frinso IoT!
For support, contact: support@frinso.com
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

Generated on: ${new Date().toLocaleString('en-IN')}
    `
    
    const blob = new Blob([receipt], { type: 'text/plain' })
    const url = window.URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `Frinso-Receipt-${data.receipt.transactionId}.txt`
    a.click()
    window.URL.revokeObjectURL(url)
  }

  return (
    <>
      <style jsx>{`
        @keyframes fadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }
        @keyframes slideUp {
          from { transform: translateY(50px); opacity: 0; }
          to { transform: translateY(0); opacity: 1; }
        }
        @keyframes bounce {
          0%, 100% { transform: translateY(0) scale(1); }
          50% { transform: translateY(-15px) scale(1.1); }
        }
        
        /* Mobile Responsive Styles */
        @media (max-width: 640px) {
          .modal-content {
            margin: 10px !important;
            max-height: 95vh !important;
            overflow-y: auto !important;
          }
          .header-padding {
            padding: 30px 20px !important;
          }
          .confetti-icon {
            font-size: 60px !important;
            margin-bottom: 15px !important;
          }
          .header-title {
            font-size: 24px !important;
          }
          .header-subtitle {
            font-size: 14px !important;
          }
          .content-padding {
            padding: 24px 16px !important;
          }
          .amount-text {
            font-size: 24px !important;
          }
          .receipt-card {
            padding: 20px !important;
          }
          .button-stack {
            flex-direction: column !important;
          }
          .button-stack button {
            width: 100% !important;
          }
          .date-grid {
            grid-template-columns: 1fr !important;
          }
        }
        
        /* Tablet Responsive Styles */
        @media (min-width: 641px) and (max-width: 1024px) {
          .modal-content {
            max-width: 90% !important;
            margin: 20px !important;
          }
          .header-padding {
            padding: 40px 30px !important;
          }
          .confetti-icon {
            font-size: 80px !important;
          }
        }
      `}</style>

      <div style={{
        position: 'fixed', 
        top: 0, 
        left: 0, 
        right: 0, 
        bottom: 0,
        background: 'rgba(0,0,0,0.75)', 
        backdropFilter: 'blur(8px)',
        display: 'flex', 
        alignItems: 'center', 
        justifyContent: 'center',
        zIndex: 10000, 
        padding: '0',
        animation: 'fadeIn 0.3s ease',
        overflowY: 'auto'
      }}>
        <div 
          className="modal-content"
          style={{
            background: 'white', 
            borderRadius: '24px',
            maxWidth: '650px', 
            width: '100%',
            margin: '20px',
            boxShadow: '0 30px 80px rgba(0,0,0,0.4)',
            overflow: 'hidden', 
            animation: 'slideUp 0.5s ease',
            maxHeight: '90vh',
            overflowY: 'auto'
          }}
        >
          {/* Confetti Header */}
          <div 
            className="header-padding"
            style={{
              background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
              padding: '50px 40px', 
              textAlign: 'center', 
              position: 'relative',
              overflow: 'hidden'
            }}
          >
            <div 
              className="confetti-icon"
              style={{
                fontSize: '100px', 
                marginBottom: '20px',
                animation: 'bounce 1.5s infinite',
                filter: 'drop-shadow(0 10px 20px rgba(0,0,0,0.2))'
              }}
            >🎉</div>
            
            <h2 
              className="header-title"
              style={{
                fontSize: '36px', 
                fontWeight: '900',
                color: 'white', 
                marginBottom: '12px',
                textShadow: '0 2px 10px rgba(0,0,0,0.2)'
              }}
            >
              Congratulations!
            </h2>
            <p 
              className="header-subtitle"
              style={{
                fontSize: '18px', 
                color: 'rgba(255,255,255,0.95)',
                fontWeight: '600'
              }}
            >
              🎊 Your subscription has been successfully renewed 🎊
            </p>
          </div>

          {/* Receipt Details */}
          <div 
            className="content-padding"
            style={{ padding: '40px' }}
          >
            {/* Success Banner */}
            <div style={{
              background: 'linear-gradient(135deg, #dcfce7, #bbf7d0)',
              padding: '16px', 
              borderRadius: '12px',
              border: '2px solid #10b981', 
              marginBottom: '24px',
              textAlign: 'center'
            }}>
              <p style={{
                fontSize: '13px', 
                color: '#166534',
                fontWeight: '700', 
                margin: 0, 
                lineHeight: 1.6
              }}>
                ✅ Payment receipt sent to <strong style={{ wordBreak: 'break-word' }}>{data.receipt.customerEmail}</strong><br/>
                📱 SMS confirmation sent to your registered mobile number
              </p>
            </div>

            {/* Receipt Card */}
            <div 
              className="receipt-card"
              style={{
                background: '#f8fafc', 
                padding: '28px',
                borderRadius: '16px', 
                marginBottom: '28px',
                border: '2px solid #e2e8f0'
              }}
            >
              <div style={{
                display: 'flex', 
                alignItems: 'center', 
                gap: '12px',
                marginBottom: '20px', 
                paddingBottom: '16px',
                borderBottom: '2px solid #e2e8f0',
                flexWrap: 'wrap'
              }}>
                <div style={{
                  width: '48px', 
                  height: '48px',
                  background: 'linear-gradient(135deg, #6366f1, #4f46e5)',
                  borderRadius: '12px', 
                  display: 'flex',
                  alignItems: 'center', 
                  justifyContent: 'center',
                  fontSize: '24px',
                  flexShrink: 0
                }}>💳</div>
                <div style={{ flex: 1, minWidth: '150px' }}>
                  <h3 style={{
                    fontSize: '20px', 
                    fontWeight: '900',
                    color: '#0f172a', 
                    margin: 0
                  }}>
                    Payment Receipt
                  </h3>
                  <p style={{
                    fontSize: '12px', 
                    color: '#64748b',
                    margin: 0, 
                    marginTop: '4px'
                  }}>
                    Transaction completed successfully
                  </p>
                </div>
              </div>
              
              <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                {/* Transaction ID */}
                <div style={{
                  display: 'flex', 
                  justifyContent: 'space-between',
                  alignItems: 'center', 
                  padding: '12px',
                  background: 'white', 
                  borderRadius: '8px',
                  gap: '12px',
                  flexWrap: 'wrap'
                }}>
                  <div style={{ flex: 1, minWidth: '120px' }}>
                    <p style={{ fontSize: '12px', color: '#94a3b8', margin: 0, marginBottom: '4px' }}>
                      Transaction ID
                    </p>
                    <p style={{ 
                      fontSize: '14px', 
                      fontWeight: '800', 
                      color: '#0f172a', 
                      margin: 0,
                      wordBreak: 'break-all'
                    }}>
                      {data.receipt.transactionId}
                    </p>
                  </div>
                  <div style={{
                    padding: '6px 12px', 
                    background: '#dcfce7',
                    borderRadius: '8px', 
                    fontSize: '11px',
                    fontWeight: '800', 
                    color: '#166534',
                    whiteSpace: 'nowrap'
                  }}>
                    PAID ✅
                  </div>
                </div>
                
                {/* Amount Paid */}
                <div style={{
                  display: 'flex', 
                  justifyContent: 'space-between',
                  alignItems: 'center', 
                  padding: '16px',
                  background: 'linear-gradient(135deg, #eff6ff, #dbeafe)',
                  borderRadius: '8px', 
                  border: '2px solid #3b82f6',
                  gap: '12px',
                  flexWrap: 'wrap'
                }}>
                  <span style={{ fontSize: '16px', color: '#1e40af', fontWeight: '700' }}>
                    Amount Paid:
                  </span>
                  <span 
                    className="amount-text"
                    style={{ fontSize: '32px', fontWeight: '900', color: '#10b981' }}
                  >
                    ₹{data.subscription.amount.toLocaleString('en-IN')}
                  </span>
                </div>
                
                {/* Validity Dates */}
                <div 
                  className="date-grid"
                  style={{
                    display: 'grid', 
                    gridTemplateColumns: 'repeat(2, 1fr)',
                    gap: '12px'
                  }}
                >
                  <div style={{
                    padding: '12px', 
                    background: 'white',
                    borderRadius: '8px'
                  }}>
                    <p style={{ fontSize: '12px', color: '#94a3b8', margin: 0, marginBottom: '6px' }}>
                      Valid From
                    </p>
                    <p style={{ fontSize: '14px', fontWeight: '800', color: '#0f172a', margin: 0 }}>
                      {new Date(data.subscription.startDate).toLocaleDateString('en-IN', {
                        day: '2-digit', month: 'short', year: 'numeric'
                      })}
                    </p>
                  </div>
                  
                  <div style={{
                    padding: '12px', 
                    background: 'white',
                    borderRadius: '8px'
                  }}>
                    <p style={{ fontSize: '12px', color: '#94a3b8', margin: 0, marginBottom: '6px' }}>
                      Valid Till
                    </p>
                    <p style={{ fontSize: '14px', fontWeight: '800', color: '#10b981', margin: 0 }}>
                      {new Date(data.subscription.endDate).toLocaleDateString('en-IN', {
                        day: '2-digit', month: 'short', year: 'numeric'
                      })}
                    </p>
                  </div>
                </div>

                {/* Subscription Plan */}
                <div style={{
                  padding: '12px', 
                  background: 'white',
                  borderRadius: '8px'
                }}>
                  <p style={{ fontSize: '12px', color: '#94a3b8', margin: 0, marginBottom: '6px' }}>
                    Subscription Plan
                  </p>
                  <p style={{ 
                    fontSize: '14px', 
                    fontWeight: '800', 
                    color: '#0f172a', 
                    margin: 0,
                    wordBreak: 'break-word'
                  }}>
                    {data.subscription.planName || 'N/A'}
                  </p>
                </div>
              </div>
            </div>

            {/* Action Buttons */}
            <div 
              className="button-stack"
              style={{ 
                display: 'flex', 
                gap: '12px', 
                marginBottom: '20px' 
              }}
            >
              <button
                onClick={downloadReceipt}
                style={{
                  flex: 1, 
                  padding: '18px',
                  background: 'linear-gradient(135deg, #6366f1, #4f46e5)',
                  color: 'white', 
                  border: 'none',
                  borderRadius: '14px', 
                  fontSize: '16px',
                  fontWeight: '800', 
                  cursor: 'pointer',
                  display: 'flex', 
                  alignItems: 'center',
                  justifyContent: 'center', 
                  gap: '10px',
                  boxShadow: '0 8px 20px rgba(99, 102, 241, 0.4)',
                  transition: 'all 0.3s',
                  minWidth: '0'
                }}
                onMouseOver={(e) => {
                  e.currentTarget.style.transform = 'translateY(-2px)'
                  e.currentTarget.style.boxShadow = '0 12px 30px rgba(99, 102, 241, 0.5)'
                }}
                onMouseOut={(e) => {
                  e.currentTarget.style.transform = 'translateY(0)'
                  e.currentTarget.style.boxShadow = '0 8px 20px rgba(99, 102, 241, 0.4)'
                }}
              >
                <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
                  <polyline points="7 10 12 15 17 10"></polyline>
                  <line x1="12" y1="15" x2="12" y2="3"></line>
                </svg>
                <span style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  Download Receipt
                </span>
              </button>
              
              <button
                onClick={onClose}
                style={{
                  padding: '18px 32px',
                  background: '#f1f5f9',
                  color: '#64748b', 
                  border: 'none',
                  borderRadius: '14px', 
                  fontSize: '16px',
                  fontWeight: '800', 
                  cursor: 'pointer',
                  transition: 'all 0.3s',
                  whiteSpace: 'nowrap',
                  minWidth: '100px'
                }}
                onMouseOver={(e) => {
                  e.currentTarget.style.background = '#e2e8f0'
                }}
                onMouseOut={(e) => {
                  e.currentTarget.style.background = '#f1f5f9'
                }}
              >
                Close
              </button>
            </div>

            {/* Footer Note */}
            <p style={{
              fontSize: '12px', 
              color: '#94a3b8',
              textAlign: 'center', 
              margin: 0,
              wordBreak: 'break-word'
            }}>
              Need help? Contact us at <strong style={{ color: '#6366f1' }}>support@frinso.com</strong>
            </p>
          </div>
        </div>
      </div>
    </>
  )
}