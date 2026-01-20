import { Ctx, Start, Update } from 'nestjs-telegraf';
import { Context } from 'telegraf';
import { BotService } from './bot.service';
import { UserService } from '../user/user.service';

const REGISTER_MESSAGE =
  '*Поздравляем!*\nВы успешно зарегистрированы как партнер https://resylife.ru!\n\n*Ваша партнёрская ссылка:*\nhttps://resylife.ru/?ref=';
const EXIST_MESSAGE =
  'Вы уже зарегистрированы как партнер https://resylife.ru!\n\n*Ваша партнёрская ссылка:*\nhttps://resylife.ru/?ref=';

@Update()
export class BotUpdate {
  constructor(
    private readonly _botService: BotService,
    private readonly _userService: UserService,
  ) {}

  @Start()
  public async onStartHandler(@Ctx() ctx: Context) {
    const user = ctx.from;
    if (!user) return;

    const result = await this._userService.createUser(
      user.id,
      user.first_name,
      user.last_name ?? '',
      user.username ?? '',
    );

    await this._botService.sendMessage(
      user.id,
      `${result ? REGISTER_MESSAGE : EXIST_MESSAGE}` + user.id,
      'MarkdownV2',
    );
  }
}
