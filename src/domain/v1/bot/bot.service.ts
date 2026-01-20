import { Injectable } from '@nestjs/common';
import { InjectBot } from 'nestjs-telegraf';
import { Context, Telegraf } from 'telegraf';
import * as fs from 'fs';
import { InputFile } from 'telegraf/types';

@Injectable()
export class BotService {
  constructor(@InjectBot() private readonly _bot: Telegraf<Context>) {}

  public async sendMessage(
    id: number,
    message: string,
    parseMode: 'HTML' | 'MarkdownV2' = 'HTML',
  ) {
    await this._bot.telegram.sendMessage(
      id,
      parseMode === 'MarkdownV2' ? this._escapeMarkdown(message) : message,
      {
        parse_mode: parseMode,
        link_preview_options: { is_disabled: true },
      },
    );
  }

  /**
   * Отправка Excel-документа
   * @param id - ID чата или пользователя
   * @param caption - Подпись к документу (опционально)
   * @param filePath - Путь к файлу на сервере
   * @param fileName - Имя файла для отображения (если не указано, будет использовано имя файла из filePath)
   */
  public async sendExcelDocument(
    id: number,
    filePath: string,
    caption?: string,
    fileName?: string,
  ): Promise<void> {
    try {
      if (!fs.existsSync(filePath)) {
        throw new Error(`Файл не найден: ${filePath}`);
      }

      // Проверяем расширение файла
      const fileExtension = filePath.split('.').pop()?.toLowerCase();
      if (!['xlsx', 'xls'].includes(fileExtension || '')) {
        console.warn(`Файл ${filePath} может не быть Excel-документом`);
      }

      // Читаем файл и создаем InputFile
      const fileBuffer = fs.readFileSync(filePath);
      const finalFileName =
        fileName || filePath.split('/').pop() || 'document.xlsx';

      const inputFile: InputFile = {
        source: fileBuffer,
        filename: finalFileName,
      };

      // Отправляем документ
      await this._bot.telegram.sendDocument(id, inputFile, {
        caption: caption,
        parse_mode: 'HTML',
      });

      console.log(`Excel документ отправлен в чат ${id}: ${finalFileName}`);
    } catch (error) {
      console.error('Ошибка при отправке Excel документа:', error);
      throw error;
    }
  }

  /**
   * Отправка Excel-документа из Buffer (без сохранения на диск)
   * @param id - ID чата или пользователя
   * @param fileBuffer - Buffer с содержимым Excel-файла
   * @param fileName - Имя файла (например: 'report.xlsx')
   * @param caption - Подпись к документу (опционально)
   */
  public async sendExcelFromBuffer(
    id: number,
    fileBuffer: Buffer,
    fileName: string,
    caption?: string,
  ): Promise<void> {
    try {
      const inputFile: InputFile = {
        source: fileBuffer,
        filename: fileName,
      };

      await this._bot.telegram.sendDocument(id, inputFile, {
        caption: this._escapeMarkdown(`${caption}`),
        parse_mode: 'MarkdownV2',
      });

      console.log(`Excel документ отправлен в чат ${id}: ${fileName}`);
    } catch (error) {
      console.error('Ошибка при отправке Excel документа:', error);
      throw error;
    }
  }

  /**
   * Отправка сообщения с документом (старый метод, для обратной совместимости)
   */
  public async sendFile(
    id: number,
    message: string,
    filePath: string,
    parseMode: 'HTML' | 'MarkdownV2' = 'HTML',
  ) {
    await this.sendMessage(id, message, parseMode);
  }

  private _escapeMarkdown(text: string): string {
    const specialChars = [
      '_',
      '[',
      ']',
      '(',
      ')',
      '~',
      '`',
      '>',
      '#',
      '+',
      '-',
      '=',
      '|',
      '{',
      '}',
      '.',
      '!',
    ];

    return text
      .split('')
      .map((char) => {
        return specialChars.includes(char) ? '\\' + char : char;
      })
      .join('');
  }
}
