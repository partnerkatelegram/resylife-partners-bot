import { Injectable } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { BotService } from '../bot/bot.service';
import { GoogleService } from '../google/google.service';
import ExcelJS from 'exceljs';
import * as fs from 'fs';
import * as path from 'path';
import * as fsPromises from 'fs/promises';

@Injectable()
export class ScheduleService {
  constructor(
    private readonly _googleService: GoogleService,
    private readonly _botService: BotService,
  ) {}

  @Cron(CronExpression.EVERY_DAY_AT_7PM)
  public async broadcastReview() {
    const users = await this._googleService.getAllUserID();

    for (const userID of users) {
      const sales = await this._googleService.getSalesByTelegramId(userID);

      if (sales.length === 0) {
        continue;
      }

      let totalAmount = 0;
      let totalCommission = 0;
      let totalCommissionPaid = 0;
      let totalCommissionNotPaid = 0;

      // Создаем новую рабочую книгу для каждого пользователя
      const workbook = new ExcelJS.Workbook();
      const worksheet = workbook.addWorksheet('Отчёт');

      // Настраиваем колонки
      worksheet.columns = [
        { header: 'Дата', key: 'date', width: 25 },
        { header: 'Сумма продажи', key: 'amount', width: 15 },
        { header: 'Ваша комиссия', key: 'commission', width: 15 },
        { header: 'Выплачено', key: 'is_paid', width: 12 },
      ];

      // Добавляем данные
      sales.forEach((item) => {
        // Форматируем данные для Excel
        const rowData = {
          date: new Date(item.date),
          amount: item.amount,
          commission: item.commission,
          is_paid: item.is_paid ? 'Да' : 'Нет',
        };

        const row = worksheet.addRow(rowData);

        // Форматируем ячейку с датой
        row.getCell('date').numFmt = 'dd.mm.yyyy hh:mm:ss';

        // Форматируем числовые ячейки
        row.getCell('amount').numFmt = '#,##0.00';
        row.getCell('commission').numFmt = '#,##0.00';

        // Считаем статистику
        totalAmount += item.amount;
        totalCommission += item.commission;
        if (item.is_paid) {
          totalCommissionPaid += item.commission;
        } else {
          totalCommissionNotPaid += item.commission;
        }
      });

      // Стилизация заголовков
      const headerRow = worksheet.getRow(1);
      headerRow.font = { bold: true, size: 12 };
      headerRow.fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: 'FFE0E0E0' },
      };
      headerRow.alignment = { vertical: 'middle', horizontal: 'center' };

      worksheet.addRow({});
      const reportsDir = path.join(process.cwd(), 'reports');
      if (!fs.existsSync(reportsDir)) {
        fs.mkdirSync(reportsDir, { recursive: true });
      }

      const timestamp = new Date()
        .toISOString()
        .replace(/:/g, '-')
        .replace(/\./g, '-');
      const fileName = `${userID}-${timestamp}-payments.xlsx`;
      const filePath = path.join(reportsDir, fileName);

      try {
        await workbook.xlsx.writeFile(filePath);
      } catch (err) {
        console.error('Полная ошибка:', err);
      }

      const MESSAGE = `
        <b>Приветствуем!</b>\n\nВаш ежедневный отчёт готов:\nПо вашей ссылке за всё время купили товара на ${totalAmount.toFixed(2)} ₽\n<b>Ваш доход с продаж:</b> ${totalCommission.toFixed(2)} ₽\n<b>Вам уже выплачено:</b> ${totalCommissionPaid.toFixed(2)} ₽\n<b>Ожидает выплаты:</b> ${totalCommissionNotPaid.toFixed(2)} ₽
      `;

      try {
        await this._botService.sendExcelDocument(
          userID,
          filePath,
          MESSAGE,
          fileName,
        );
        await this._safeDeleteFile(filePath);
      } catch (error) {
        console.error(`${error}`);
      }
    }
  }

  private async _safeDeleteFile(
    filePath: string,
    force: boolean = false,
  ): Promise<void> {
    try {
      if (fs.existsSync(filePath) || force) {
        await fsPromises.unlink(filePath);
        console.log(`Файл удален: ${filePath}`);
      }
    } catch (deleteError) {
      console.error(`Ошибка при удалении файла ${filePath}:`, deleteError);
      // Не пробрасываем ошибку дальше, чтобы не скрывать оригинальную ошибку отправки
    }
  }
}
