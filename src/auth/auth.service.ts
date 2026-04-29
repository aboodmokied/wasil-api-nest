import { Injectable, UnauthorizedException } from '@nestjs/common';
import { UsersService } from '../users/users.service';
import { OtpService } from '../otp/otp.service';
import { JwtService } from '@nestjs/jwt';

@Injectable()
export class AuthService {
  constructor(
    private usersService: UsersService,
    private otpService: OtpService,
    private jwtService: JwtService,
  ) {}

  async requestOtp(phone: string) {
    if (!phone) {
      throw new UnauthorizedException('Phone number is required');
    }
    const otp = await this.otpService.generateOTP(phone);
    // const otp = '123456';
    return { success: true, message: 'OTP sent successfully', _dev_otp: otp }; // _dev_otp for testing purposes
  }

  async verifyOtp(phone: string, otp: string) {
    await this.otpService.verifyOTP(phone, otp);

    let user = await this.usersService.findByPhone(phone);
    let isNewUser = false;
    if (!user) {
      user = await this.usersService.create({ phone });
      isNewUser = true;
    }

    const payload = { sub: user.id, phone: user.phone };
    const accessToken = this.jwtService.sign(payload);

    return {
      accessToken,
      isNewUser,
      user,
    };
  }
}
