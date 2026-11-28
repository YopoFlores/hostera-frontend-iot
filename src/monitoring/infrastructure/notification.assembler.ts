import { HttpResponse } from '@angular/common/http';
import { resourcesFromResponse } from '../../shared/infrastructure/resources-from-response';
import {
  Notification,
  NotificationAttributes,
} from '../domain/model/notification.entity';

/** Resource payload of a notification, as exchanged with the API. */
export type NotificationResource = Partial<NotificationAttributes>;

/**
 * Maps notification resources into Monitoring domain entities.
 */
export class NotificationAssembler {
  /**
   * @param resource - Resource payload.
   * @returns Domain entity.
   */
  static toEntityFromResource(resource: NotificationResource): Notification {
    return new Notification({ ...resource });
  }

  /**
   * Parses the resources of a response and maps them into entities.
   * @param response - HTTP response with the resources.
   * @returns Domain entities.
   */
  static toEntitiesFromResponse(response: HttpResponse<unknown>): Notification[] {
    return resourcesFromResponse<NotificationResource>(response, 'notifications').map(
      (resource) => this.toEntityFromResource(resource),
    );
  }
}
