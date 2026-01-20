import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { TelegrafModule } from 'nestjs-telegraf';
import { BotModule } from './v1/bot/bot.module';
import { ScheduleModule } from '@nestjs/schedule';
import { UserModule } from './v1/user/user.module';
import { GoogleModule } from './v1/google/google.module';
import { SaleModule } from './v1/sale/sale.module';
import { ScheduleModule as BroadcastModule } from './v1/schedule/schedule.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
    }),
    TelegrafModule.forRoot({
      token: `${process.env.TG_BOT_TOKEN}`,
    }),
    ScheduleModule.forRoot(),
    BotModule,
    UserModule,
    GoogleModule,
    SaleModule,
    BroadcastModule,
  ],
  providers: [],
})
export class AppModule {}
