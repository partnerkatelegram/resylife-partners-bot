import { Injectable, Logger } from '@nestjs/common';
import { GoogleService } from '../google/google.service';
import { BotService } from '../bot/bot.service';

@Injectable()
export class SaleService {
  private readonly _logger: Logger = new Logger(SaleService.name);

  constructor(
    private readonly _googleService: GoogleService,
    private readonly _botService: BotService,
  ) {}

  public async newSale(telegram_id: number, amount: number) {
    try {
      await this._googleService.saveSale(telegram_id, amount);
      await this._botService.sendMessage(
        telegram_id,
        `У вас новая продажа на сумму ${amount} ₽!`,
      );
    } catch (error) {
      // eslint-disable-next-line @typescript-eslint/no-unsafe-member-access
      this._logger.error(`Error: ${error.message}`);
    }
  }
}
