import { Injectable } from '@nestjs/common';
import { GoogleService } from '../google/google.service';

@Injectable()
export class UserService {
  constructor(private readonly _googleService: GoogleService) {}
  public async createUser(
    telegram_id: number,
    first_name: string,
    last_name: string,
    username: string,
  ) {
    const userExist = await this._googleService.checkUser(telegram_id);
    if (userExist) return false;

    await this._googleService.saveUser(
      telegram_id,
      first_name,
      last_name,
      username,
    );

    return true;
  }
}
