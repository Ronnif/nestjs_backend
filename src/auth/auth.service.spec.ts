import { Test, TestingModule } from '@nestjs/testing';
import { AuthService } from './auth.service';
import { PrismaService } from '../prisma/prisma.service';
import { JwtService } from '@nestjs/jwt';
import { RegisterDto } from './dto/register.dto';
import { Role } from 'common/enums/role.enum';

describe('AuthService', () => {
  let service: AuthService;
  let prisma: PrismaService;
  let moduleRef: TestingModule;

  beforeEach(async () => {
    moduleRef = await Test.createTestingModule({
      providers: [
        AuthService,
        JwtService,
        {
          provide: PrismaService,
          useValue: {
            user: {
              findFirst: jest.fn(),
              create: jest.fn(),
              findUnique: jest.fn(),
            },
          },
        },
      ],
    }).compile();

    service = moduleRef.get<AuthService>(AuthService);
    prisma = moduleRef.get<PrismaService>(PrismaService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

 it('should register a new user', async () => {
  const dto: RegisterDto = {
    firstName: 'Test',
    lastName: 'User',
    dni: '12345678',
    phone: '987654321',
    username: 'testuser',
    password: 'password123',
    role: Role.USER,
  };

  (prisma.user.findFirst as jest.Mock).mockResolvedValue(null);
  (prisma.user.create as jest.Mock).mockResolvedValue({
    id: 1,
    ...dto,
    password: 'hashedpassword',
    role: Role.USER,
  });

  const jwtService = moduleRef.get<JwtService>(JwtService);
  jest.spyOn(jwtService, 'sign').mockReturnValue('fake-jwt-token');
  jest.spyOn(jwtService, 'decode').mockReturnValue({ exp: 1234567890 }); // <-- Mockea expiry

  const result = await service.register(dto);
  expect(result).toHaveProperty('access_token', 'fake-jwt-token');
  expect(result).toHaveProperty('expiry', 1234567890); // <-- Verifica expiry
  expect(result.user).toMatchObject({
    id: 1,
    firstName: 'Test',
    lastName: 'User',
    dni: '12345678',
    phone: '987654321',
    username: 'testuser',
    role: Role.USER,
  });
});
});