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
    if (!phone) throw new UnauthorizedException('Phone number is required');
    
    const user = await this.usersService.findByPhone(phone);
    if (user) {
      const payload = { sub: user.id, phone: user.phone };
      const accessToken = this.jwtService.sign(payload);
      return { exists: true, accessToken, user, message: 'Welcome back' };
    }

    const otp = await this.otpService.generateOTP(phone);
    return { exists: false, success: true, message: 'OTP sent successfully', _dev_otp: otp };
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

    return { accessToken, isNewUser, user };
  }

  async guestLogin(deviceId: string) {
    if (!deviceId) throw new UnauthorizedException('Device ID is required');

    let user = await this.usersService.findByDeviceId(deviceId);
    if (!user) {
      user = await this.usersService.create({ deviceId, isGuest: true });
    }

    const payload = { sub: user.id, deviceId: user.deviceId, isGuest: user.isGuest };
    const accessToken = this.jwtService.sign(payload);

    return { accessToken, user };
  }

  async getProfile(userId: string) {
    return this.usersService.findById(userId);
  }
}
