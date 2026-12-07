import { useId, useRef } from "react";

import { productDescriptionHtmlToText } from "../lib/fourthwall";

interface MaterialInfoProps {
  productName: string;
  detailsHtml: string;
}

export function MaterialInfo({ productName, detailsHtml }: MaterialInfoProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const dialogId = useId();
  const hasDetails = Boolean(productDescriptionHtmlToText(detailsHtml));
  const formattedDetailsHtml = detailsHtml.replace(
    /<p>\s*(?:<(?:strong|b)>\s*)?Care instructions\s*:?(?:\s|&nbsp;)*(?:<\/(?:strong|b)>\s*)?<\/p>/gi,
    "<p><strong>Care instructions</strong></p>",
  );

  return (
    <>
      <button
        className="material-info__trigger"
        type="button"
        aria-label={`Materials and care for ${productName}`}
        aria-haspopup="dialog"
        aria-controls={dialogId}
        title="Materials & care"
        onClick={() => dialogRef.current?.showModal()}
      >
        <svg width="26" height="26" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path
            d="M4 4h16v16H4Z"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          <path
            d="M8 4v2m0 4v4m0 4v2M12 4v6m0 4v6M16 4v2m0 4v4m0 4v2M4 8h6m4 0h6M4 12h2m4 0h4m4 0h2M4 16h6m4 0h6"
            stroke="currentColor"
            strokeWidth="1.5"
          />
        </svg>
      </button>
      <dialog
        ref={dialogRef}
        id={dialogId}
        className="material-info__dialog"
        aria-label={`Materials and care for ${productName}`}
        onClick={(event) => {
          if (event.target === event.currentTarget) {
            dialogRef.current?.close();
          }
        }}
      >
        <div className="material-info__panel">
          <button
            className="material-info__close"
            type="button"
            aria-label="Close materials and care"
            onClick={() => dialogRef.current?.close()}
          >
            <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true">
              <path d="m4 4 12 12M16 4 4 16" stroke="currentColor" strokeWidth="1.5" />
            </svg>
          </button>
          {hasDetails ? (
            <>
              <h2 className="material-info__heading">Materials</h2>
              <div
                className="material-info__content"
                dangerouslySetInnerHTML={{ __html: formattedDetailsHtml }}
              />
            </>
          ) : (
            <p>Material details aren’t available for this item yet.</p>
          )}
        </div>
      </dialog>
    </>
  );
}
