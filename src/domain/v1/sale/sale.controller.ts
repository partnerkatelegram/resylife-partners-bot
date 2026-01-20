import { Body, Controller, Post } from '@nestjs/common';
import { SaleService } from './sale.service';

@Controller('v1/sale')
export class SaleController {
  constructor(private readonly _saleService: SaleService) {}

  @Post('new')
  async newSale(@Body() body: { telegram_id: number; amount: number }) {
    await this._saleService.newSale(body.telegram_id, body.amount);
  }
}
