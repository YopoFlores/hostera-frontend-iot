import { HttpResponse } from '@angular/common/http';
import { resourcesFromResponse } from '../../shared/infrastructure/resources-from-response';
import {
  Incident,
  IncidentAttributes,
} from '../domain/model/incident.entity';

/** Resource payload of a incident, as exchanged with the API. */
export type IncidentResource = Partial<IncidentAttributes>;

/**
 * Maps incident resources into Monitoring domain entities.
 */
export class IncidentAssembler {
  /**
   * @param resource - Resource payload.
   * @returns Domain entity.
   */
  static toEntityFromResource(resource: IncidentResource): Incident {
    return new Incident({ ...resource });
  }

  /**
   * Parses the resources of a response and maps them into entities.
   * @param response - HTTP response with the resources.
   * @returns Domain entities.
   */
  static toEntitiesFromResponse(response: HttpResponse<unknown>): Incident[] {
    return resourcesFromResponse<IncidentResource>(response, 'incidents').map(
      (resource) => this.toEntityFromResource(resource),
    );
  }
}
