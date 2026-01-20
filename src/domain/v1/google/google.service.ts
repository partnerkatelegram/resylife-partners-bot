import { Injectable, Logger } from '@nestjs/common';
import { google, sheets_v4 } from 'googleapis';
import Sheets = sheets_v4.Sheets;
import { SaleData } from './google.types';

@Injectable()
export class GoogleService {
  private readonly _sheets: Sheets;
  private readonly _logger: Logger = new Logger(GoogleService.name);

  constructor() {
    const auth = new google.auth.GoogleAuth({
      // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
      credentials: JSON.parse(`${process.env.GOOGLE_CREDENTIALS}`),
      scopes: ['https://www.googleapis.com/auth/spreadsheets'],
    });

    this._sheets = google.sheets({ version: 'v4', auth });
  }

  public async checkUser(id: number): Promise<boolean> {
    const spreadsheetId = process.env.GOOGLE_SHEET_ID || '';
    const range = 'Пользователи!A:A';
    try {
      const response = await this._sheets.spreadsheets.values.get({
        spreadsheetId,
        range,
      });

      const rows = response.data.values || [];
      for (const row of rows) {
        if (row[0] && Number(row[0]) === id) {
          return true;
        }
      }

      return false;
    } catch (error) {
      this._logger.error(
        // eslint-disable-next-line @typescript-eslint/no-unsafe-member-access
        `Error checking user in Google Sheets: ${error.message}`,
      );
    }
    return false;
  }

  public async saveUser(
    id: number,
    first_name: string,
    last_name: string,
    username: string,
  ) {
    const spreadsheetId = process.env.GOOGLE_SHEET_ID || '';
    const range = 'Пользователи!A:F';
    const valueInputOption = 'USER_ENTERED';

    const values = [
      [
        id,
        username,
        first_name,
        last_name,
        `https://resylife.ru/?ref=${id}`,
        new Date().toISOString(),
        0,
        0,
        0,
      ],
    ];

    try {
      await this._sheets.spreadsheets.values.append({
        spreadsheetId,
        range,
        valueInputOption,
        insertDataOption: 'INSERT_ROWS',
        requestBody: {
          values,
        },
      });
    } catch (error) {
      console.error('Error saving user to Google Sheets:', error);
      throw error;
    }
  }

  public async saveSale(telegram_id: number, amount: number) {
    const spreadsheetId = process.env.GOOGLE_SHEET_ID || '';
    const range = 'Продажи!A:E';
    const valueInputOption = 'USER_ENTERED';

    const values = [
      [telegram_id, amount, amount * 0.3, new Date().toISOString(), false],
    ];

    try {
      await this._sheets.spreadsheets.values.append({
        spreadsheetId,
        range,
        valueInputOption,
        insertDataOption: 'INSERT_ROWS',

        requestBody: {
          values,
        },
      });
    } catch (error) {
      // eslint-disable-next-line @typescript-eslint/no-unsafe-member-access
      this._logger.error(`${error.message}`);
    }
  }

  public async getAllUserID(): Promise<number[]> {
    const spreadsheetId = process.env.GOOGLE_SHEET_ID || '';
    const range = 'Пользователи!A:A'; // Колонка A содержит telegram_id

    try {
      const response = await this._sheets.spreadsheets.values.get({
        spreadsheetId,
        range,
      });

      const rows = response.data.values || [];
      const telegramIds: number[] = [];

      const startIndex = rows.length > 0 && this._isHeaderRow(rows[0]) ? 1 : 0;

      for (let i = startIndex; i < rows.length; i++) {
        const row = rows[i];
        if (row && row[0]) {
          const telegramId = Number(row[0]);
          if (!isNaN(telegramId) && telegramId > 0) {
            telegramIds.push(telegramId);
          }
        }
      }

      return Array.from(new Set(telegramIds)).sort((a, b) => a - b);
    } catch (error) {
      this._logger.error('Error getting Telegram IDs from Users sheet:', error);
      throw error;
    }
  }

  async getSalesByTelegramId(telegram_id: number): Promise<SaleData[]> {
    const spreadsheetId = process.env.GOOGLE_SHEET_ID || '';
    const range = 'Продажи!A:E'; // A: telegram_id, B: amount, C: commission, D: date, E: is_paid

    try {
      const response = await this._sheets.spreadsheets.values.get({
        spreadsheetId,
        range,
      });

      const rows = response.data.values || [];
      const sales: SaleData[] = [];

      // Начинаем с индекса 1, чтобы пропустить заголовки (если они есть)
      const startIndex = rows.length > 0 && this._isHeaderRow(rows[0]) ? 1 : 0;

      for (let i = startIndex; i < rows.length; i++) {
        const row = rows[i];

        if (row && row.length >= 5) {
          const rowTelegramId = Number(row[0]);
          if (rowTelegramId === telegram_id) {
            const sale = {
              telegram_id: rowTelegramId,
              amount: parseFloat(
                `${row[1]}`.replace(/[^\d,]/g, '').replace(',', '.'),
              ),
              commission: parseFloat(
                `${row[2]}`.replace(/[^\d,]/g, '').replace(',', '.'),
              ),
              // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
              date: row[3] || '',
              // eslint-disable-next-line @typescript-eslint/no-unsafe-call, @typescript-eslint/no-unsafe-member-access
              is_paid: row[4]?.toString().toLowerCase() === 'true',
              row_index: i + 1,
            };
            sales.push(sale);
          }
        }
      }

      return sales;
    } catch (error) {
      this._logger.error('Error getting sales from Google Sheets:', error);
      throw error;
    }
  }

  private _isHeaderRow(row: any[]): boolean {
    if (!row || row.length === 0) return false;

    // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment, @typescript-eslint/no-unsafe-call, @typescript-eslint/no-unsafe-member-access
    const firstCell = row[0]?.toString().toLowerCase();
    const headerKeywords = ['telegram', 'id', 'telegram_id', 'пользователь'];

    // eslint-disable-next-line @typescript-eslint/no-unsafe-call, @typescript-eslint/no-unsafe-member-access
    return headerKeywords.some((keyword) => firstCell.includes(keyword));
  }
}
