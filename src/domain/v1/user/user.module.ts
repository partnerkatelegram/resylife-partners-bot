import { Module } from '@nestjs/common';
import { UserService } from './user.service';
import { GoogleModule } from '../google/google.module';

@Module({
  imports: [GoogleModule],
  providers: [UserService],
  exports: [UserService],
})
export class UserModule {}
