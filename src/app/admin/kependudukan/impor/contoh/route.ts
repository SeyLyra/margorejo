import writeExcelFile from "write-excel-file/node";
import { getUser } from "@/lib/auth";
import { COLUMNS } from "@/lib/resident-import";

export async function GET() {
  if (!(await getUser())) return new Response("Tidak ditemukan", { status: 404 });
  const row = (cells: string[]) => cells.map((value) => ({ value, type: String, format: "@" }));
  const blank = Array.from({ length: 500 }, () => COLUMNS.map(() => ({ value: "", type: String, format: "@" })));
  const file = await writeExcelFile(
    [
      COLUMNS.map((value) => ({ value, type: String, fontWeight: "bold" as const })),
      row(["0000800000000001", "Margorejo No. 1", "0000800000000011", "Contoh Bapak", "L", "17/08/1980", "Kepala Keluarga", "Petani", "Ya", "Margorejo", "1", "Sukoharjo", "Kawin", "SMA/SMK", "2500000", "Ada", "Ada", "Ada"]),
      row(["0000800000000001", "Margorejo No. 1", "0000800000000012", "Contoh Ibu", "P", "21/04/1983", "Istri", "", "Ya", "Margorejo", "2", "Sukoharjo", "Kawin", "SMP", "", "", "", ""]),
      ...blank,
    ],
    { columns: [20, 30, 20, 28, 14, 14, 18, 18, 12, 14, 10, 18, 18, 16, 14, 10, 14, 10].map((width) => ({ width })) },
  ).toBuffer();
  return new Response(new Uint8Array(file), {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": 'attachment; filename="contoh-data-warga.xlsx"',
      "Cache-Control": "private, no-store",
    },
  });
}
