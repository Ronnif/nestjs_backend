import { Test, TestingModule } from '@nestjs/testing';
import { ActionsService } from './actions.service';
import { PointsService } from '../points/points.service';
import { PrismaService } from '../prisma/prisma.service';
import { RealtimeGateway } from '../realtime/realtime.gateway';

describe('ActionsService', () => {
  let service: ActionsService;
  let prismaMock: any;
  let realtimeGatewayMock: any;

  beforeEach(async () => {
    prismaMock = {
      action: {
        create: jest.fn(),
        findMany: jest.fn(),
        findUnique: jest.fn(),
        update: jest.fn(),
        delete: jest.fn(),
      },
      user: {
        findUnique: jest.fn(),
      },
    };

    realtimeGatewayMock = {
      emitActionUpdate: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ActionsService,
        {
          provide: PrismaService,
          useValue: prismaMock,
        },
        {
          provide: PointsService,
          useValue: {
            create: jest.fn(),
          },
        },
        {
          provide: RealtimeGateway,
          useValue: realtimeGatewayMock,
        },
      ],
    }).compile();

    service = module.get<ActionsService>(ActionsService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  // Agrega aquí tus tests usando prismaMock y realtimeGatewayMock
});