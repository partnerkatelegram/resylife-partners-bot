import { Module } from '@nestjs/common';
import { SaleService } from './sale.service';
import { BotModule } from '../bot/bot.module';
import { GoogleModule } from '../google/google.module';
import { SaleController } from './sale.controller';

@Module({
  imports: [GoogleModule, BotModule],
  providers: [SaleService],
  exports: [SaleService],
  controllers: [SaleController],
})
export class SaleModule {}
