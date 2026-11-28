/** What an incident is about. */
export type IncidentType = 'room-climate' | 'water-leak' | 'low-stock';

/** How urgent an incident is. */
export type IncidentSeverity = 'warning' | 'critical';

/** Life cycle of an incident. */
export type IncidentStatus = 'open' | 'acknowledged' | 'resolved';

/** Attributes of an {@link Incident}, as exchanged with the API. */
export interface IncidentAttributes {
  id: number | null;
  propertyId: number | null;
  deviceId: number | null;
  type: IncidentType;
  severity: IncidentSeverity;
  status: IncidentStatus;
  roomId: number | null;
  inventoryItemId: number | null;
  title: string;
  detail: string;
  /** How many readings detected the problem while it was active. */
  occurrences: number;
  /** Whether the incident took its room out of sale. */
  roomBlocked: boolean;
  openedAt: string;
  acknowledgedAt: string | null;
  resolvedAt: string | null;
  resolutionNote: string;
  resolvedAutomatically: boolean;
}

/**
 * Incident entity within the Monitoring bounded context: a problem that the sensors detected
 * in a room or in the stock of an item and that the staff handles.
 */
export class Incident implements IncidentAttributes {
  id: number | null;
  propertyId: number | null;
  deviceId: number | null;
  type: IncidentType;
  severity: IncidentSeverity;
  status: IncidentStatus;
  roomId: number | null;
  inventoryItemId: number | null;
  title: string;
  detail: string;
  occurrences: number;
  roomBlocked: boolean;
  openedAt: string;
  acknowledgedAt: string | null;
  resolvedAt: string | null;
  resolutionNote: string;
  resolvedAutomatically: boolean;

  /** @param params - Entity attributes. */
  constructor({
    id = null,
    propertyId = null,
    deviceId = null,
    type = 'room-climate',
    severity = 'warning',
    status = 'open',
    roomId = null,
    inventoryItemId = null,
    title = '',
    detail = '',
    occurrences = 1,
    roomBlocked = false,
    openedAt = '',
    acknowledgedAt = null,
    resolvedAt = null,
    resolutionNote = '',
    resolvedAutomatically = false,
  }: Partial<IncidentAttributes> = {}) {
    this.id = id;
    this.propertyId = propertyId;
    this.deviceId = deviceId;
    this.type = type;
    this.severity = severity;
    this.status = status;
    this.roomId = roomId;
    this.inventoryItemId = inventoryItemId;
    this.title = title;
    this.detail = detail;
    this.occurrences = occurrences;
    this.roomBlocked = roomBlocked;
    this.openedAt = openedAt;
    this.acknowledgedAt = acknowledgedAt;
    this.resolvedAt = resolvedAt;
    this.resolutionNote = resolutionNote;
    this.resolvedAutomatically = resolvedAutomatically;
  }

  /** Whether the staff still has to handle the incident. */
  get isActive(): boolean {
    return this.status !== 'resolved';
  }

  /** Whether the incident is critical. */
  get isCritical(): boolean {
    return this.severity === 'critical';
  }
}
