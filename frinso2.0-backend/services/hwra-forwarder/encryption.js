const crypto = require('crypto')

/**
 * HWRA/ODAMS API Encryption Utilities
 * Implements RSA + AES encryption as per ODAMS API v1.0
 */

class HwraEncryption {
  constructor(publicKeyPem, tokenId) {
    this.publicKeyPem = publicKeyPem
    this.tokenId = tokenId
  }

  /**
   * Generate signature header using RSA encryption
   * Format: tokenId$*timestamp encrypted with RSA public key
   */
  generateSignature() {
    try {
      const timestamp = new Date().toISOString().replace('T', ' ').substring(0, 23)
      const message = `${this.tokenId}$*${timestamp}`
      
      const publicKey = crypto.createPublicKey(this.publicKeyPem)
      
      const encrypted = crypto.publicEncrypt(
        {
          key: publicKey,
          padding: crypto.constants.RSA_PKCS1_OAEP_PADDING,
          oaepHash: 'sha256',
        },
        Buffer.from(message, 'utf8')
      )
      
      return encrypted.toString('base64')
    } catch (error) {
      console.error('❌ Signature generation failed:', error.message)
      throw new Error('Failed to generate signature')
    }
  }

  /**
   * Encrypt payload using AES-256-ECB
   * Secret key: SHA-256 hash of tokenId
   */
  encryptPayload(jsonPayload) {
    try {
      // 1. Hash token ID with SHA-256 to get AES key
      const aesKey = crypto
        .createHash('sha256')
        .update(this.tokenId, 'utf8')
        .digest()

      // 2. Create AES cipher (ECB mode, no IV needed)
      const cipher = crypto.createCipheriv('aes-256-ecb', aesKey, null)
      cipher.setAutoPadding(true)

      // 3. Encrypt the JSON string
      const jsonString = JSON.stringify(jsonPayload)
      let encrypted = cipher.update(jsonString, 'utf8', 'base64')
      encrypted += cipher.final('base64')

      return encrypted
    } catch (error) {
      console.error('❌ Payload encryption failed:', error.message)
      throw new Error('Failed to encrypt payload')
    }
  }

  /**
   * Build complete ODAMS API request
   */
  buildApiRequest(payload, deviceId) {
    const signature = this.generateSignature()
    const encryptedPayload = this.encryptPayload(payload)

    return {
      headers: {
        'signature': signature,
        'X-Device-Id': deviceId,
        'Content-Type': 'text/plain',
      },
      body: encryptedPayload
    }
  }
}

module.exports = HwraEncryption