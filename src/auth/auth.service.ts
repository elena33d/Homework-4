import { createHash, randomBytes } from 'node:crypto';
import { ConflictException, Injectable, NotFoundException, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import bcrypt from 'bcrypt';
import { QueryFailedError, Repository } from 'typeorm';
import { User } from '../users/entities/user.entity.js';
import { LoginDto, MeDto, RegisterDto, TokenPairDto } from './dto/auth.dto.js';
import { RefreshToken } from './entities/refresh-token.entity.js';

export const BCRYPT_ROUNDS = 10;
const DAY_MS = 24 * 60 * 60 * 1000;
// хеш для неіснуючої пошти: час відповіді не видає, чи є такий користувач
const DUMMY_HASH = bcrypt.hashSync('dummy-password', BCRYPT_ROUNDS);
const hashToken = (token: string) => createHash('sha256').update(token).digest('hex');

@Injectable()
export class AuthService {
  constructor(
    @InjectRepository(User) private readonly users: Repository<User>,
    @InjectRepository(RefreshToken) private readonly tokens: Repository<RefreshToken>,
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
  ) {}

  /** Роль не береться з запиту: спрацьовує значення за замовчуванням "user" */
  async register({ email, password }: RegisterDto): Promise<User> {
    const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);
    try {
      return await this.users.save(this.users.create({ email, passwordHash }));
    } catch (error) {
      if (error instanceof QueryFailedError && (error.driverError as { code?: string }).code === '23505') {
        throw new ConflictException('User with this email already exists');
      }
      throw error;
    }
  }

  async login({ email, password }: LoginDto): Promise<TokenPairDto> {
    const user = await this.users.findOneBy({ email });
    const matches = await bcrypt.compare(password, user?.passwordHash ?? DUMMY_HASH);
    if (!user || !matches) throw new UnauthorizedException('Invalid email or password');
    return this.issueTokens(user);
  }

  async refresh(refreshToken: string): Promise<TokenPairDto> {
    // Один запит DELETE ... RETURNING: з двох паралельних запитів токен дістанеться лише одному
    const result = await this.tokens
      .createQueryBuilder()
      .delete()
      .where('token_hash = :hash AND expires_at > now()', { hash: hashToken(refreshToken) })
      .returning('user_id')
      .execute();
    const userId = (result.raw as { user_id: string }[])[0]?.user_id;
    const user = userId ? await this.users.findOneBy({ id: userId }) : null;
    if (!user) throw new UnauthorizedException('Invalid refresh token');
    return this.issueTokens(user);
  }

  async logout(userId: string, refreshToken: string): Promise<void> {
    const result = await this.tokens.delete({ userId, tokenHash: hashToken(refreshToken) });
    if (!result.affected) throw new NotFoundException('Refresh token not found');
  }

  async me(userId: string): Promise<MeDto> {
    const user = await this.users.findOneBy({ id: userId });
    if (!user) throw new UnauthorizedException('User no longer exists');
    return { id: user.id, email: user.email, role: user.role };
  }

  private async issueTokens(user: User): Promise<TokenPairDto> {
    const accessToken = await this.jwt.signAsync({ sub: user.id, role: user.role });
    const refreshToken = randomBytes(48).toString('base64url');
    const days = this.config.getOrThrow<number>('JWT_REFRESH_TTL_DAYS');
    await this.tokens.insert({
      userId: user.id,
      tokenHash: hashToken(refreshToken),
      expiresAt: new Date(Date.now() + days * DAY_MS),
    });
    return { accessToken, refreshToken };
  }
}
