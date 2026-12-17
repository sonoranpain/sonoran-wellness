import type { ReactNode } from "react";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { PageBehavior } from "@/components/PageBehavior";
import { Consultation } from "@/components/Consultation";
import { intakeAvailable } from "@/lib/intake-config";
import type { PagePath } from "@/lib/site";
import { clinicalReviews } from "@/i18n/clinical-reviews";
import { en } from "@/i18n/en";
export type { PagePath } from "@/lib/site";

export type ServicePath = "/stem-cell-therapy" | "/regenerative-medicine";

export function FirstLightPage({ children, path = "/" }: { children: ReactNode; path?: PagePath }) {
  const service = path === "/stem-cell-therapy" || path === "/regenerative-medicine";
  const embedded = service || path === "/";
  const compact = !embedded && path !== "/dr-ruchir-gupta";
  const reviewDate = clinicalReviews[path];
  return (
    <div id="top" data-service={service ? path : undefined} className={service ? "first-light service" : "first-light"}>
      <Header currentPath={path} compact={compact} />
      <main id="main" tabIndex={-1}>
        {children}
        {reviewDate && (
          <p className="review-credit">
            {en.reviewedBy} <a href="/dr-ruchir-gupta">{en.physicianName}</a> ·{" "}
            <time dateTime={reviewDate}>{new Date(reviewDate + "T00:00:00Z").toLocaleDateString("en-US", { dateStyle: "long", timeZone: "UTC" })}</time>
          </p>
        )}
        {embedded && <Consultation service={service} available={intakeAvailable()} />}
      </main>
      <Footer currentPath={path} hasForm={embedded || path === "/request-a-consultation"} />
      <PageBehavior path={path} />
    </div>
  );
}
