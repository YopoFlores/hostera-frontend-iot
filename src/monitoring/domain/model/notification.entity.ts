/** Team of the property to which a notification is addressed. */
export type NotificationAudience = 'maintenance' | 'front-desk' | 'storekeeper';

/** What happened to the incident of a notification. */
export type NotificationKind =
  'incident-opened' | 'incident-escalated' | 'incident-resolved';

/** Attributes of a {@link Notification}, as exchanged with the API. */
export interface NotificationAttributes {
  id: number | null;
  propertyId: number | null;
  incidentId: number | null;
  audience: NotificationAudience;
  kind: NotificationKind;
  severity: 'warning' | 'critical';
  message: string;
  createdAt: string;
  readAt: string | null;
}

/**
 * Notification entity within the Monitoring bounded context: a message to one team of the
 * property about an incident.
 */
export class Notification implements NotificationAttributes {
  id: number | null;
  propertyId: number | null;
  incidentId: number | null;
  audience: NotificationAudience;
  kind: NotificationKind;
  severity: 'warning' | 'critical';
  message: string;
  createdAt: string;
  readAt: string | null;

  /** @param params - Entity attributes. */
  constructor({
    id = null,
    propertyId = null,
    incidentId = null,
    audience = 'maintenance',
    kind = 'incident-opened',
    severity = 'warning',
    message = '',
    createdAt = '',
    readAt = null,
  }: Partial<NotificationAttributes> = {}) {
    this.id = id;
    this.propertyId = propertyId;
    this.incidentId = incidentId;
    this.audience = audience;
    this.kind = kind;
    this.severity = severity;
    this.message = message;
    this.createdAt = createdAt;
    this.readAt = readAt;
  }

  /** Whether the team already read the notification. */
  get isRead(): boolean {
    return this.readAt !== null;
  }
}
