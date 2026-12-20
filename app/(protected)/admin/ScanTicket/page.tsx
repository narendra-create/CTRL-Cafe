import QrCodeScanner from "@/app/Features/QrCodeScanner";
import { requireAdmin } from "@/lib/utils/helperFunctions";
import React from "react";

const ScanTicket = async () => {
  // --protected-check
  await requireAdmin();

  return (
    <main>
      <QrCodeScanner />
    </main>
  );
};

export default ScanTicket;
