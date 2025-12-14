import { WebSocketGateway, WebSocketServer } from '@nestjs/websockets';
import { Server } from 'socket.io';

@WebSocketGateway({ cors: true })
export class RealtimeGateway {
  @WebSocketServer()
  server: Server;

  // Emitir actualización de incidentes
  emitIncidentUpdate(incident: any) {
    this.server.emit('incidentUpdate', incident);
  }

  // Emitir actualización de acciones positivas
  emitActionUpdate(action: any) {
    this.server.emit('actionUpdate', action);
  }

  // Emitir actualización de ranking
  emitRankingUpdate(ranking: any) {
    this.server.emit('rankingUpdate', ranking);
  }

  // Emitir actualización de zonas contaminadas
  emitZoneUpdate(zone: any) {
    this.server.emit('zoneUpdate', zone);
  }

  // Emitir solicitud de recompensa
  emitRewardRedemptionRequest(request: any) {
    this.server.emit('rewardRedemptionRequest', request);
  }

  // Emitir actualización de recompensa
  emitRewardRedemptionUpdate(request: any) {
    this.server.emit('rewardRedemptionUpdate', request);
  }
}