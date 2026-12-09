"use client";

import { saveEmailAttachmentToFiles } from "../actions";

export default function SaveAttachmentButton({ attachmentId }: { attachmentId: string }) {
  return (
    <button
      type="button"
      onClick={async () => {
        const result = await saveEmailAttachmentToFiles(attachmentId);
        if (result.error) {
          window.alert(result.error);
        } else {
          window.alert("Saved to My Files.");
        }
      }}
      className="text-brand-3 hover:underline"
    >
      Save to My Files
    </button>
  );
}
