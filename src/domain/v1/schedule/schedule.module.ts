import { Module } from '@nestjs/common';
import { ScheduleService } from './schedule.service';
import { GoogleModule } from '../google/google.module';
import { BotModule } from '../bot/bot.module';

@Module({
  imports: [GoogleModule, BotModule],
  providers: [ScheduleService],
})
export class ScheduleModule {}
