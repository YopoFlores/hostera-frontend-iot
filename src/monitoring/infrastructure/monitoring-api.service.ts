import { HttpHeaders, HttpResponse } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { BaseApiService } from '../../shared/infrastructure/base-api.service';
import { RecordReadingCommand } from '../domain/record-reading.command';
import { IncidentResource } from './incident.assembler';
import { IotDeviceResource } from './iot-device.assembler';
import { NotificationResource } from './notification.assembler';

/**
 * Infrastructure gateway for Monitoring bounded-context endpoints: IoT devices, their
 * readings, incidents, and notifications.
 */
@Injectable({ providedIn: 'root' })
export class MonitoringApiService extends BaseApiService {
  private readonly iotDevicesEndpoint = this.createEndpoint<IotDeviceResource>(
    environment.iotDevicesEndpointPath,
  );
  private readonly incidentsEndpoint = this.createEndpoint<IncidentResource>(
    environment.incidentsEndpointPath,
  );
  private readonly notificationsEndpoint =
    this.createEndpoint<NotificationResource>(
      environment.notificationsEndpointPath,
    );

  /** @param propertyId - The ID of the property whose devices are fetched. */
  getIotDevices(
    propertyId: number,
  ): Observable<HttpResponse<IotDeviceResource[]>> {
    return this.iotDevicesEndpoint.getAll({ propertyId });
  }

  /** @param propertyId - The ID of the property whose incidents are fetched. */
  getIncidents(
    propertyId: number,
  ): Observable<HttpResponse<IncidentResource[]>> {
    return this.incidentsEndpoint.getAll({ propertyId });
  }

  /** @param propertyId - The ID of the property whose notifications are fetched. */
  getNotifications(
    propertyId: number,
  ): Observable<HttpResponse<NotificationResource[]>> {
    return this.notificationsEndpoint.getAll({ propertyId });
  }

  /**
   * Sends a reading signed with the key of the device, as the physical sensor does.
   * @param command - Device, key, metric, and value.
   */
  recordReading(command: RecordReadingCommand): Observable<HttpResponse<unknown>> {
    return this.http.post(
      `${this.iotDevicesEndpoint.endpointUrl}/${command.deviceId}/readings`,
      { metric: command.metric, value: command.value },
      {
        headers: new HttpHeaders({ 'X-Device-Key': command.deviceKey }),
        observe: 'response',
      },
    );
  }

  /** @param incidentId - The ID of the incident that the staff acknowledges. */
  acknowledgeIncident(
    incidentId: number,
  ): Observable<HttpResponse<IncidentResource>> {
    return this.http.post<IncidentResource>(
      `${this.incidentsEndpoint.endpointUrl}/${incidentId}/acknowledgement`,
      {},
      { observe: 'response' },
    );
  }

  /**
   * @param incidentId - The ID of the incident that the staff resolves.
   * @param note - How the problem was solved.
   */
  resolveIncident(
    incidentId: number,
    note: string,
  ): Observable<HttpResponse<IncidentResource>> {
    return this.http.post<IncidentResource>(
      `${this.incidentsEndpoint.endpointUrl}/${incidentId}/resolution`,
      { note },
      { observe: 'response' },
    );
  }

  /** @param notificationId - The ID of the notification to mark as read. */
  markNotificationAsRead(
    notificationId: number,
  ): Observable<HttpResponse<NotificationResource>> {
    return this.http.post<NotificationResource>(
      `${this.notificationsEndpoint.endpointUrl}/${notificationId}/read`,
      {},
      { observe: 'response' },
    );
  }
}
