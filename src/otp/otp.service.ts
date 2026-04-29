import { Injectable, BadRequestException } from '@nestjs/common';

interface OtpData {
  otp: string;
  expiresAt: number;
}

@Injectable()
export class OtpService {
  private otps = new Map<string, OtpData>();

  async generateOTP(phone: string): Promise<string> {
    // Generate 6 digit OTP
    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    const expiresAt = Date.now() + 5 * 60 * 1000; // 5 minutes validity

    this.otps.set(phone, { otp, expiresAt });

    // In a real app we'd dispatch an SMS provider here, simulating it:
    console.log(`[SMS-MOCK] Sent OTP ${otp} to phone ${phone}`);
    return otp; // Return for testing/display purposes
  }

  async verifyOTP(phone: string, otp: string): Promise<boolean> {
    const data = this.otps.get(phone);
    if (!data) {
      throw new BadRequestException('No OTP found for this phone number or it has expired');
    }

    if (Date.now() > data.expiresAt) {
      this.otps.delete(phone);
      throw new BadRequestException('OTP has expired');
    }

    if (data.otp !== otp) {
      throw new BadRequestException('Invalid OTP');
    }

    // Success, clear it out so it can't be reused
    this.otps.delete(phone);
    return true;
  }
}
