import { api } from "../utils/request";
import { configService } from "./config";
import type {
  RdapResponse,
  DomainInfo,
  RdapServiceResponse,
  RdapEvent,
  RdapEntity,
} from "../types/rdap";

class RdapService {
  private readonly headers = {
    accept: "application/json, application/rdap+json",
  };

  async queryDomain(domain: string): Promise<RdapServiceResponse> {
    try {
      if (!this.isValidDomain(domain)) {
        return {
          success: false,
          data: null,
          error: "Invalid domain format",
        };
      }

      console.log(`🔍 Querying RDAP for domain: ${domain}`);

      const config = await configService.getConfig();
      const { data: rdapData } = await api.get<RdapResponse>(
        `${config.rdapBaseUrl}${config.domainPath}/${domain}`,
        {
          headers: this.headers,
          timeout: 10000,
        },
      );

      const registrationDate = this.extractRegistrationDate(rdapData.events);

      if (!registrationDate) {
        console.warn(`No registration date found for domain: ${domain}`);
        return {
          success: false,
          data: null,
          error: "Registration date not found in RDAP response",
          rawData: rdapData,
        };
      }

      const domainInfo = this.parseRdapResponse(rdapData, registrationDate);

      return {
        success: true,
        data: domainInfo,
        rawData: rdapData,
      };
    } catch (error: any) {
      console.error(`❌ RDAP query failed for domain: ${domain}`, error);

      return {
        success: false,
        data: null,
        error: error.message || "RDAP query failed",
      };
    }
  }

  private extractRegistrationDate(events: RdapEvent[]): string | null {
    const registrationEvent = events.find(
      (event) => event.eventAction === "registration",
    );

    return registrationEvent?.eventDate || null;
  }

  private parseRdapResponse(
    rdapData: RdapResponse,
    registrationDate: string,
  ): DomainInfo {
    const expirationEvent = rdapData.events.find(
      (e) => e.eventAction === "expiration",
    );
    const lastChangedEvent = rdapData.events.find(
      (e) => e.eventAction === "last changed",
    );

    const nameservers = rdapData.nameservers?.map((ns) => ns.ldhName) || [];

    const registrarEntity = rdapData.entities?.find((entity) =>
      entity.roles.includes("registrar"),
    );

    const registrar = this.extractRegistrarName(registrarEntity);
    const registrarId = this.extractRegistrarId(registrarEntity);

    return {
      domain: rdapData.ldhName,
      registrationDate,
      expirationDate: expirationEvent?.eventDate || null,
      lastChanged: lastChangedEvent?.eventDate || null,
      status: rdapData.status || [],
      nameservers,
      registrar,
      registrarId,
      dnssecEnabled: rdapData.secureDNS?.delegationSigned || false,
    };
  }

  private extractRegistrarName(entity?: RdapEntity): string | null {
    if (!entity?.vcardArray) return null;

    const vcardData = entity.vcardArray[1];
    const fnField = vcardData.find((field) => field[0] === "fn");

    return fnField?.[3] || null;
  }

  private extractRegistrarId(entity?: RdapEntity): string | null {
    if (!entity?.publicIds) return null;

    const ianaId = entity.publicIds.find(
      (id) => id.type === "IANA Registrar ID",
    );

    return ianaId?.identifier || null;
  }

  private isValidDomain(domain: string): boolean {
    if (!domain || typeof domain !== "string") return false;
    const domainRegex =
      /^[a-zA-Z0-9]([a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(\.[a-zA-Z0-9]([a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)*$/;

    return domainRegex.test(domain) && domain.length <= 253;
  }

  async getRawRdapData(domain: string): Promise<RdapResponse | null> {
    try {
      if (!this.isValidDomain(domain)) {
        throw new Error("Invalid domain format");
      }

      const config = await configService.getConfig();
      const response = await api.get<RdapResponse>(
        `${config.rdapBaseUrl}${config.domainPath}/${domain}`,
        {
          headers: this.headers,
          timeout: 10000,
        },
      );

      return response.data;
    } catch (error) {
      console.error(`❌ Failed to get raw RDAP data for: ${domain}`, error);
      return null;
    }
  }
}

export const rdapService = new RdapService();
export { RdapService };
