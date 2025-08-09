import { RdapService } from "../services/rdap";
import { configService } from "../services/config";
import { getRootDomain } from "../utils/domain";

let unmount: () => void;

if (import.meta.webpackHot) {
  import.meta.webpackHot?.accept();
  import.meta.webpackHot?.dispose(() => unmount?.());
}

if (document.readyState === "complete") {
  initial().then((fn) => {
    unmount = fn || (() => {});
  });
} else {
  document.addEventListener("readystatechange", () => {
    if (document.readyState === "complete") {
      initial().then((fn) => {
        unmount = fn || (() => {});
      });
    }
  });
}

async function initial() {
  let domainToQuery = "";

  try {
    domainToQuery = getRootDomain(window.location.hostname);
    console.log("Root domain to query:", domainToQuery);

    if (!domainToQuery || domainToQuery.length === 0) {
      console.warn("No valid domain found to query");
      return () => {};
    }
  } catch (error) {
    console.error("Error processing domain:", error);
    try {
      domainToQuery = window.location.hostname;
      console.log("Falling back to original hostname:", domainToQuery);
    } catch (fallbackError) {
      console.error("Error accessing hostname:", fallbackError);
      return () => {};
    }
  }

  if (domainToQuery) {
    const rdapService = new RdapService();
    const config = await configService.getConfig();

    rdapService
      .queryDomain(domainToQuery)
      .then((response) => {
        if (response.success && response.data?.registrationDate) {
          const registrationDate = new Date(response.data.registrationDate);
          const now = new Date();
          const daysSinceRegistration = Math.ceil(
            (now.getTime() - registrationDate.getTime()) /
              (1000 * 60 * 60 * 24),
          );

          if (daysSinceRegistration <= config.dayThreshold) {
            console.log(
              `Domain registered within ${config.dayThreshold} days - showing phishing warning`,
            );
            createPhishingWarningUI(
              response.data.domain,
              daysSinceRegistration,
            );
          } else {
            console.log(
              `Domain registration is older than ${config.dayThreshold} days - no warning needed`,
            );
          }
        } else {
          console.log("No registration date available or query failed");
        }
      })
      .catch((error) => {
        console.error("RDAP query failed:", error);
      });
  }

  return () => {};
}

async function createPhishingWarningUI(
  domain: string,
  daysSinceRegistration: number,
) {
  try {
    const cssContent = await fetchCSS();
    const styleSheet = document.createElement("style");
    styleSheet.textContent = cssContent;
    document.head.appendChild(styleSheet);

    const overlay = document.createElement("div");
    overlay.id = "extension-phishing-warning";

    const card = document.createElement("div");
    card.className = "warning-card";

    const header = document.createElement("div");
    header.className = "warning-header";
    header.textContent = "Domain Recently Registered";

    const content = document.createElement("div");
    content.className = "warning-content";

    const message = document.createElement("div");
    message.className = "warning-message";
    message.textContent = `This ${domain} was recently registered (${daysSinceRegistration} days ago). Be careful with the information you are entering on this website.`;

    const buttonContainer = document.createElement("div");
    buttonContainer.className = "warning-buttons";

    const learnMoreBtn = document.createElement("button");
    learnMoreBtn.className = "warning-btn warning-btn-learn";
    learnMoreBtn.textContent = "Learn More";
    learnMoreBtn.onclick = () => {
      window.open(
        "https://www.consumer.ftc.gov/articles/how-recognize-and-avoid-phishing-scams",
        "_blank",
      );
    };

    const understandBtn = document.createElement("button");
    understandBtn.className = "warning-btn warning-btn-understand";
    understandBtn.textContent = "I Understand";
    understandBtn.onclick = () => {
      overlay.remove();
      styleSheet.remove();
    };

    buttonContainer.appendChild(learnMoreBtn);
    buttonContainer.appendChild(understandBtn);

    content.appendChild(message);
    content.appendChild(buttonContainer);

    card.appendChild(header);
    card.appendChild(content);

    overlay.appendChild(card);
    document.body.appendChild(overlay);

    return () => {
      try {
        overlay.remove();
        styleSheet.remove();
      } catch (error) {
        console.error("Error removing warning UI:", error);
      }
    };
  } catch (error) {
    console.error("Error creating phishing warning UI:", error);
    return () => {};
  }
}

async function fetchCSS() {
  try {
    const cssUrl = new URL("./warning-styles.css", import.meta.url);
    const response = await fetch(cssUrl);
    const text = await response.text();
    return response.ok ? text : Promise.reject(text);
  } catch (error) {
    console.error("Error fetching CSS:", error);
    return ""; // Return empty CSS on error
  }
}
