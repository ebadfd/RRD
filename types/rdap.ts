// RDAP (Registration Data Access Protocol) interfaces

export interface RdapResponse {
  rdapConformance: string[];
  notices: RdapNotice[];
  ldhName: string;
  unicodeName: string;
  nameservers: RdapNameserver[];
  secureDNS: RdapSecureDNS;
  publicIds: RdapPublicId[];
  redacted: RdapRedacted[];
  objectClassName: string;
  status: string[];
  events: RdapEvent[];
  entities: RdapEntity[];
  links: RdapLink[];
  handle?: string;
}

export interface RdapNotice {
  title: string;
  description: string[];
  links: RdapLink[];
}

export interface RdapNameserver {
  ldhName: string;
  unicodeName: string;
  objectClassName: string;
  handle: string;
  status: string[];
}

export interface RdapSecureDNS {
  delegationSigned: boolean;
  maxSigLife: number;
}

export interface RdapPublicId {
  type: string;
  identifier: string;
}

export interface RdapRedacted {
  name: {
    type: string;
  };
  prePath: string;
  pathLang: string;
  method: string;
}

export interface RdapEvent {
  eventAction: string;
  eventDate: string;
}

export interface RdapEntity {
  vcardArray: [string, any[][]];
  roles: string[];
  publicIds?: RdapPublicId[];
  objectClassName: string;
  handle: string;
  entities?: RdapEntity[];
  links?: RdapLink[];
}

export interface RdapLink {
  value: string;
  rel: string;
  href: string;
  type: string;
}

// Simplified response for easier consumption
export interface DomainInfo {
  domain: string;
  registrationDate: string | null;
  expirationDate: string | null;
  lastChanged: string | null;
  status: string[];
  nameservers: string[];
  registrar: string | null;
  registrarId: string | null;
  dnssecEnabled: boolean;
}

// Service response types
export interface RdapServiceResponse {
  success: boolean;
  data: DomainInfo | null;
  rawData?: RdapResponse;
  error?: string;
}

export interface RdapServiceError {
  message: string;
  code?: string;
  status?: number;
}
