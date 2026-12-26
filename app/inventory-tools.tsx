import { useState } from "react";
import { importInventory, inventoryLog, inventory } from "./orders";
import { money } from "./catalog";

export function InventoryTools({
  rows,
  reload,
}: {
  rows: Awaited<ReturnType<typeof inventory>>;
  reload: () => Promise<void>;
}) {
  const [changes, setChanges] = useState<Awaited<ReturnType<typeof inventoryLog>>>([]);
  const [csv,setCsv] = useState("");
  const [status,setStatus] = useState("");
  const [busy,setBusy] = useState(false);
  const template = [
    "SKU,Original price,Original stock,Original threshold,New price,New stock,New threshold",
    ...rows.map((r) => [r.sku,r.price,r.stock,r.threshold,r.price,r.stock,r.threshold].join(",")),
  ].join("\r\n");
  return (
    <div className="space-y-3 my-4">
      <details className="rounded-lg border p-3">
        <summary className="cursor-pointer font-semibold">Bulk stock and price updates</summary>
        <p>Download your offers, edit the three New columns and upload the CSV. Keep up to 500 rows per update. The entire batch is checked before saving.</p>
        <a href={"data:text/csv;charset=utf-8," + encodeURIComponent(template)}
          download="inventory.csv" className="block text-blue-700 underline my-3">Download inventory CSV</a>
        <label>Inventory CSV
          <input type="file" accept=".csv,text/csv" disabled={busy}
            onChange={async (e)=>{
              const file = e.target.files?.[0];
              setCsv("");
              setStatus("");
              if (!file) return;
              if (file.size > 80000) return setStatus("Choose a file under 80 KB.");
              try {setCsv(await file.text());}
              catch {setStatus("Cannot read this file.");}
            }}/>
        </label>
        {csv && <p>{csv.trim().split(/\r?\n/).length-1} rows selected</p>}
        <button type="button" disabled={busy || !csv} onClick={async()=>{
          setBusy(true);
          try {
            const message = await importInventory(csv);
            if (message) setStatus(message);
            else {
              setCsv("");
              await reload();
              setStatus("Inventory import complete.");
            }
          } catch {setStatus("Refresh your inventory to check the import.");}
          finally {setBusy(false);}
        }}>Apply inventory file</button>
        <p role="status">{status}</p>
      </details>
      <details className="rounded-lg border p-3" onToggle={(e)=>{
        if (e.currentTarget.open) inventoryLog().then(setChanges).catch(()=>setStatus("Could not load movements."));
      }}>
        <summary className="cursor-pointer font-semibold">Stock movement history</summary>
        <p>Last 60 changes, including checkout and cancellation adjustments.</p>
        {changes.map((row) => (
          <div key={row.id} className="border-t py-2">
            <strong>{row.name}</strong>
            <p>{row.previous ?? "New"} → {row.stock} units · {money(row.price)}</p>
            <time className="text-xs" dateTime={row.date}>{new Date(row.date).toLocaleString("en-IN")}</time>
          </div>
        ))}
      </details>
    </div>
  );
}

