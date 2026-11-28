import { HttpResponse } from '@angular/common/http';
import { resourcesFromResponse } from '../../shared/infrastructure/resources-from-response';
import {
  IotDevice,
  IotDeviceAttributes,
} from '../domain/model/iot-device.entity';

/** Resource payload of a iot device, as exchanged with the API. */
export type IotDeviceResource = Partial<IotDeviceAttributes>;

/**
 * Maps iot device resources into Monitoring domain entities.
 */
export class IotDeviceAssembler {
  /**
   * @param resource - Resource payload.
   * @returns Domain entity.
   */
  static toEntityFromResource(resource: IotDeviceResource): IotDevice {
    return new IotDevice({ ...resource });
  }

  /**
   * Parses the resources of a response and maps them into entities.
   * @param response - HTTP response with the resources.
   * @returns Domain entities.
   */
  static toEntitiesFromResponse(response: HttpResponse<unknown>): IotDevice[] {
    return resourcesFromResponse<IotDeviceResource>(response, 'iot-devices').map(
      (resource) => this.toEntityFromResource(resource),
    );
  }
}
