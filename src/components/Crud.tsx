"use client";
import React, { useEffect, useRef, useState } from "react";
import { Pagination, ConfigProvider } from "antd";
import {
  Pencil,
  Plus,
  Trash2,
  Search,
  FileDown,
  Upload,
  FileSpreadsheet,
  Printer,
} from "lucide-react";
import Swal from "sweetalert2";
import { toast } from "react-hot-toast";
import {
  downloadTemplateExcel,
  exportToExcel,
  normalizeHeaderKey,
  parseExcelDate,
  printTableDocument,
  readSpreadsheetRows,
  type ExportColumn,
} from "@/lib/exportPrint";









export type SelectOption = {
  label: string;  
  value: string | number;  
};

export type CrudFilter = {
  key: string;
  label?: string;
  placeholder?: string;
  options: Array<string | SelectOption>;
  optionsFromField?: string;
  value: string;
  onChange: (value: string) => void;
  matchRow: (row: any, selectedValue: string) => boolean;
};

export type Field = {
  name: string;           
  label: string;          
  type?: "text" | "number" | "date" | "time" | "select";  
  options?: Array<string | SelectOption>;  
  required?: boolean;     
  minLength?: number;     
  displayName?: string;   
  placeholder?: string;   
  
  format?: (val: any, row: any) => string;
  valueFromRow?: (row: any) => any;
  printLabel?: string;
  printMaxLength?: number;
  
  render?: (val: any, row: any) => React.ReactNode;
  hideInForm?: boolean;   
  readOnly?: boolean;     
  
  
  onInputChange?: (value: string, form: HTMLFormElement) => void;
  
  
  onSelectChange?: (value: string, form: HTMLFormElement) => void;
};

export default function Crud({
  storeKey,
  title,
  fields,
  searchKeys,
  showIndex,
  idField,
  monthField,
  defaultValues,
  fixedValues,
  pageSize = 10,
  enableImport = true,
  enableExport = true,
  enablePrint = true,
  filters,
  printSingleLineRows = false,
  printConfigFields,
  onImportRow,
}: {
  storeKey: string;       
  title?: string;         
  fields: Field[];        
  searchKeys: string[];   
  showIndex?: boolean;    
  idField?: string;       
  monthField?: string;    
  defaultValues?: Record<string, any>;  
  fixedValues?: Record<string, any>;    
  pageSize?: number;                    
  enableImport?: boolean;               
  enableExport?: boolean;               
  enablePrint?: boolean;                
  filters?: CrudFilter[];               
  printSingleLineRows?: boolean;
  printConfigFields?: string[];
  onImportRow?: (rawRow: Record<string, any>, rowIndex: number) => Record<string, any> | null;
}) {
  const idKey = idField ?? "id";          
  const [rows, setRows] = useState<any[]>([]);      
  const [q, setQ] = useState("");             
  const [editing, setEditing] = useState<any | null>(null);  
  const [open, setOpen] = useState(false);    
  const [loadingData, setLoadingData] = useState(true);  
  const [monthValue, setMonthValue] = useState("");  
  const [currentPage, setCurrentPage] = useState(1); 
  const [importing, setImporting] = useState(false);
  const importFileRef = useRef<HTMLInputElement>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});  
  const [liveErrors, setLiveErrors] = useState<Record<string, { invalid: boolean; msg: string }>>({});  
  const [selectedPrintFields, setSelectedPrintFields] = useState<string[]>(
    printConfigFields ?? [],
  );

  const docTitle =
    title ||
    `Data ${storeKey
      .replace(/_/g, " ")
      .replace(/\b\w/g, (ch) => ch.toUpperCase())}`;

  
  const getMonthKey = (val: any): string | null => {
    if (!val) return null;
    const d = new Date(val);
    if (isNaN(d.getTime())) return null;
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
  };

  const getMonthLabel = (val: any): string => {
    const d = new Date(val);
    if (isNaN(d.getTime())) return "Tanpa Tanggal";
    return d.toLocaleDateString("id-ID", { month: "long", year: "numeric" });
  };

  
  const isNikField = (f: Field) => /nik/i.test(f.name);
  
  const isHpField = (f: Field) =>
    /no_hp|noHp|no_wa|hp|telepon|whatsapp/i.test(f.name);

  
  const getMinLength = (f: Field): number => {
    if (f.minLength !== undefined) return f.minLength;
    if (isNikField(f)) return 16;
    if (isHpField(f)) return 10;
    return 0;
  };

  
  const validateForm = (fd: FormData): boolean => {
    const newErrors: Record<string, string> = {};
    let hasError = false;

    fields.forEach((f) => {
      if (f.hideInForm) return;
      const v = fd.get(f.name);
      const raw = v === null || v === undefined ? "" : String(v);
      if (raw === "") return;

      if (
        f.type === "number" &&
        !/^-?(?:\d+(?:[.,]\d+)?|[.,]\d+)$/.test(raw.trim())
      ) {
        newErrors[f.name] = "Masukkan angka yang valid";
        hasError = true;
        return;
      }

      const minLen = getMinLength(f);
      if (minLen > 0 && raw.length < minLen) {
        newErrors[f.name] = "Jumlah nomor belum sesuai";
        hasError = true;
      }
    });

    
    fields.forEach((f) => {
      if (!isNikField(f)) return;
      const v = fd.get(f.name);
      const raw = v === null || v === undefined ? "" : String(v);
      if (raw === "") return;
      if (raw.length < getMinLength(f)) return;

      const duplicate = rows.find((r) => {
        if (editing && editing[idKey] && String(r[idKey]) === String(editing[idKey]))
          return false;
        return String(r[f.name] ?? "") === raw;
      });
      if (duplicate) {
        newErrors[f.name] = "NIK sudah digunakan";
        hasError = true;
      }
    });

    setErrors(newErrors);
    return !hasError;
  };

  
  const monthOptions: Array<{ value: string; label: string }> = [];
  if (monthField) {
    const seen = new Set<string>();
    [...rows]
      .sort(
        (a, b) =>
          new Date(a[monthField] ?? 0).getTime() -
          new Date(b[monthField] ?? 0).getTime(),
      )
      .forEach((r) => {
        const key = getMonthKey(r[monthField]);
        if (key && !seen.has(key)) {
          seen.add(key);
          monthOptions.push({ value: key, label: getMonthLabel(r[monthField]) });
        }
      });
  }

  
  
  
  const refreshData = async () => {
    try {
      setLoadingData(true);
      const res = await fetch(`/api/${storeKey}`);
      if (!res.ok) throw new Error("Gagal mengambil data");
      const data = await res.json();
      setRows(data);
    } catch (error: any) {
      console.error(error);
      toast.error("Gagal memuat data dari database.");
    } finally {
      setLoadingData(false);
    }
  };

  useEffect(() => {
    refreshData();
  }, [storeKey]);

  
  
  
  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);

    
    if (!validateForm(fd)) return;

    const obj: any = {};

    fields.forEach((f) => {
      if (f.hideInForm) return;
      const v = fd.get(f.name);
      if (v === null) {
        obj[f.name] = null;
        return;
      }

      const raw = String(v);
      if (raw === "") {
        obj[f.name] = null;
        return;
      }

      if (f.type === "number") {
        obj[f.name] = Number(raw.trim().replace(",", "."));
        return;
      }

      if (f.type === "select" && /^-?\d+$/.test(raw)) {
        obj[f.name] = Number(raw);
        return;
      }

      obj[f.name] = raw;
    });

    
    if (fixedValues) {
      Object.assign(obj, fixedValues);
    }

    
    if (editing && editing[idKey]) {
      obj.id = editing[idKey];
    }

    try {
      const res = await fetch(`/api/${storeKey}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(obj),
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => ({} as any));
        throw new Error(errData.error || "Gagal menyimpan data");
      }

      toast.success(
        editing && editing[idKey]
          ? "Data berhasil diperbarui!"
          : "Data berhasil ditambahkan!",
      );
      setOpen(false);
      setEditing(null);
      refreshData(); 
    } catch (error: any) {
      toast.error(error?.message || "Gagal menyimpan perubahan ke database.");
    }
  }

  
  const handleDelete = async (id: any) => {
    const result = await Swal.fire({
      title: "Hapus data ini?",
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: "Ya, hapus!",
      cancelButtonText: "Batal",
      confirmButtonColor: "#ef4444",
    });

    if (!result.isConfirmed) return;

    try {
      const res = await fetch(`/api/${storeKey}?id=${id}`, {
        method: "DELETE",
      });

      if (!res.ok) throw new Error("Gagal menghapus data");

      toast.error("Data telah dihapus.");
      refreshData();
    } catch (error) {
      toast.error("Gagal menghapus data dari database.");
    }
  };

  
  const handleDeleteAll = async () => {
    const targetCount = filtered.length;
    if (targetCount === 0) return;

    const result = await Swal.fire({
      title: `Hapus semua ${docTitle}?`,
      text: `Sebanyak ${targetCount} data akan dihapus permanen dari database.`,
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: "Ya, hapus semua!",
      cancelButtonText: "Batal",
      confirmButtonColor: "#dc2626",
    });

    if (!result.isConfirmed) return;

    try {
      const params = new URLSearchParams({ all: "true" });
      if (fixedValues?.status) {
        params.set("status", String(fixedValues.status));
      }
      const isFiltered = filtered.length < rows.length;
      const filteredIds = isFiltered
        ? filtered
            .map((r) => r[idKey])
            .filter((v) => v !== undefined && v !== null)
        : [];
      const res = await fetch(`/api/${storeKey}?${params.toString()}`, {
        method: "DELETE",
        ...(isFiltered
          ? {
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ ids: filteredIds }),
            }
          : {}),
      });
      if (!res.ok) {
        const errData = await res.json().catch(() => ({} as any));
        throw new Error(errData.error || "Gagal menghapus semua data");
      }
      toast.success(`Semua ${docTitle} berhasil dihapus.`);
      refreshData();
    } catch (error: any) {
      toast.error(error?.message || "Gagal menghapus semua data dari database.");
    }
  };

  const filtered = rows.filter(
    (r) =>
      (!q ||
        searchKeys.some((k) =>
          String(r[k] ?? "")
            .toLowerCase()
            .includes(q.toLowerCase()),
        )) &&
      (!monthField ||
        !monthValue ||
        getMonthKey(r[monthField]) === monthValue) &&
      (!filters ||
        filters.every((flt) => !flt.value || flt.matchRow(r, flt.value))),
  );

  const filterSignature = (filters ?? [])
    .map((f) => `${f.key}:${f.value}`)
    .join("|");

  
  
  
  type RenderItem =
    | { type: "header"; label: string }
    | { type: "row"; r: any; idx: number };

  const renderItems: RenderItem[] = [];
  if (monthField) {
    const sorted = [...filtered].sort((a, b) => {
      const da = new Date(a[monthField] ?? 0).getTime();
      const db = new Date(b[monthField] ?? 0).getTime();
      return da - db;
    });
    let lastKey = "";
    sorted.forEach((r, idx) => {
      const d = new Date(r[monthField]);
      const label = isNaN(d.getTime())
        ? "Tanpa Tanggal"
        : d.toLocaleDateString("id-ID", {
            month: "long",
            year: "numeric",
          });
      if (label !== lastKey) {
        renderItems.push({ type: "header", label });
        lastKey = label;
      }
      renderItems.push({ type: "row", r, idx });
    });
  } else {
    filtered.forEach((r, idx) => renderItems.push({ type: "row", r, idx }));
  }

  
  useEffect(() => {
    setCurrentPage(1);
  }, [q, monthValue, filterSignature]);

  const start = (currentPage - 1) * pageSize;
  const end = start + pageSize;
  const paginatedItems = renderItems.slice(start, end);

  const colSpan = fields.length + 1 + (showIndex ? 1 : 0);

  
  const getFormattedFieldValue = (f: Field, r: any) => {
    const raw = f.valueFromRow ? f.valueFromRow(r) : r?.[f.displayName ?? f.name];
    if (f.format) return f.format(raw, r);
    if (f.type === "date" && raw) {
      const d = new Date(raw);
      if (!isNaN(d.getTime())) {
        return d.toLocaleDateString("id-ID", {
          day: "numeric",
          month: "short",
          year: "numeric",
        });
      }
    }
    return raw ?? "-";
  };

  const buildExportColumns = (): ExportColumn[] =>
    fields
      .filter((f) => !(f.render && !f.format && f.hideInForm))
      .map((f) => ({
        key: f.name,
        label: f.label,
        getValue: (r) => getFormattedFieldValue(f, r),
      }));

  const handleExportExcel = () => {
    const cols = buildExportColumns();
    exportToExcel({
      filename: `export_${storeKey}`,
      sheetName: docTitle,
      columns: cols,
      rows: filtered,
      includeIndex: true,
    });
    toast.success(`Berhasil mengekspor ${filtered.length} data ke Excel.`);
  };

  const handlePrint = () => {
    const print = (includedFields?: string[]) => {
      const cols = buildExportColumns().filter(
        (column) =>
          !printConfigFields?.includes(column.key) ||
          includedFields?.includes(column.key),
      );
      const printCols = cols.map((column) => {
        const field = fields.find((candidate) => candidate.name === column.key);
        if (!field?.printLabel && field?.printMaxLength === undefined) {
          return column;
        }
        return {
          ...column,
          label: field.printLabel ?? column.label,
          getValue: (row: any, index: number) => {
            const value = column.getValue
              ? column.getValue(row, index)
              : row?.[column.key];
            return field.printMaxLength !== undefined && value != null
              ? String(value).slice(0, field.printMaxLength)
              : value;
          },
        };
      });
      const filterNotes = [
        monthValue ? `Filter Bulan: ${monthValue}` : "",
        ...(filters ?? [])
          .filter((f) => f.value)
          .map((f) => `${f.label || "Filter"}: ${f.value}`),
      ].filter(Boolean);
      printTableDocument({
        title: `LAPORAN ${docTitle.toUpperCase()}`,
        subtitle: filterNotes.length ? filterNotes.join(" | ") : undefined,
        columns: printCols,
        rows: filtered,
        includeIndex: true,
        singleLineRows: printSingleLineRows,
      });
    };

    if (!printConfigFields?.length) {
      print();
      return;
    }

    const configurableFields = fields.filter((field) =>
      printConfigFields.includes(field.name),
    );
    void Swal.fire<string[]>({
      title: "Atur Kolom Cetak",
      html: `<p class="mb-3 text-left text-sm text-slate-600">Hapus centang pada data yang tidak ingin dicetak.</p>
        <div class="grid max-h-72 grid-cols-1 gap-2 overflow-y-auto text-left sm:grid-cols-2">
          ${configurableFields
            .map(
              (field) => `
                <label class="flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm">
                  <input type="checkbox" value="${field.name}" ${
                    selectedPrintFields.includes(field.name) ? "checked" : ""
                  }>
                  <span>${field.label}</span>
                </label>`,
            )
            .join("")}
        </div>`,
      showCancelButton: true,
      confirmButtonText: "Cetak",
      cancelButtonText: "Batal",
      preConfirm: () =>
        Array.from(
          Swal.getPopup()?.querySelectorAll<HTMLInputElement>(
            'input[type="checkbox"]:checked',
          ) ?? [],
        ).map((input) => input.value),
    }).then((result) => {
      if (!result.isConfirmed || !result.value) return;
      setSelectedPrintFields(result.value);
      print(result.value);
    });
  };

  const handleDownloadTemplate = () => {
    const templateCols: ExportColumn[] = fields
      .filter((f) => !f.hideInForm && !f.readOnly)
      .map((f) => {
        let example = "";
        if (f.type === "date") example = "2024-05-18";
        else if (f.type === "time") example = "08:30";
        else if (f.type === "number") example = "10";
        else if (f.type === "select" && f.options && f.options.length > 0) {
          const first = f.options[0];
          example = typeof first === "string" ? first : String(first.label || first.value);
        } else if (/nik/i.test(f.name)) {
          example = "3326070000000001";
        } else if (/nama/i.test(f.name)) {
          example = "Contoh Nama";
        }
        return { key: f.name, label: f.label, example };
      });
    downloadTemplateExcel({
      filename: `template_${storeKey}`,
      sheetName: docTitle,
      columns: templateCols,
    });
    toast.success("Template Excel berhasil diunduh.");
  };

  const handleImportExcel = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImporting(true);
    try {
      const sheetRows = await readSpreadsheetRows(file);
      if (!sheetRows.length) {
        toast.error("File kosong atau tidak memiliki baris data.");
        return;
      }

      const importableFields = fields.filter((f) => !f.hideInForm && !f.readOnly);
      let ok = 0;
      let fail = 0;
      const errors: string[] = [];

      for (let rowIdx = 0; rowIdx < sheetRows.length; rowIdx++) {
        const rawRow = sheetRows[rowIdx];
        try {
          let payload: Record<string, any> | null = null;
          if (onImportRow) {
            payload = onImportRow(rawRow, rowIdx);
          } else {
            const normMap: Record<string, any> = {};
            Object.entries(rawRow).forEach(([k, v]) => {
              normMap[normalizeHeaderKey(k)] = v;
            });

            const obj: Record<string, any> = {};
            for (const f of importableFields) {
              const candidates = [
                f.label,
                f.name,
                f.displayName ?? "",
                normalizeHeaderKey(f.label),
                normalizeHeaderKey(f.name),
              ].filter(Boolean);

              let val: any = undefined;
              for (const key of candidates) {
                if (rawRow[key] !== undefined && rawRow[key] !== "") {
                  val = rawRow[key];
                  break;
                }
                const nk = normalizeHeaderKey(key);
                if (normMap[nk] !== undefined && normMap[nk] !== "") {
                  val = normMap[nk];
                  break;
                }
              }

              if (val === undefined || val === null || String(val).trim() === "") {
                continue;
              }

              if (f.type === "date") {
                const parsed = parseExcelDate(val);
                if (parsed) obj[f.name] = parsed;
              } else if (f.type === "number") {
                const num = Number(String(val).replace(",", "."));
                if (!isNaN(num)) obj[f.name] = num;
              } else if (f.type === "select" && f.options && f.options.length > 0) {
                const sVal = String(val).trim();
                const sLower = sVal.toLowerCase();
                
                const optList = f.options.map((o) =>
                  typeof o === "string"
                    ? { label: o, value: o }
                    : { label: o.label, value: o.value },
                );
                const matched = optList.find(
                  (o) =>
                    String(o.value).toLowerCase() === sLower ||
                    String(o.label).toLowerCase() === sLower,
                );
                if (matched) {
                  obj[f.name] = matched.value;
                } else if (/kelamin|gender/i.test(f.name)) {
                  const isFemale = /^(f|p|2|perempuan|female|wanita)$/i.test(sVal);
                  const isMale = /^(l|1|laki|laki-laki|male|pria|cowok)$/i.test(sVal);
                  if (isFemale) {
                    const femaleOpt = optList.find((o) => /^(f|p)$/i.test(String(o.value)));
                    obj[f.name] = femaleOpt ? femaleOpt.value : "P";
                  } else if (isMale) {
                    const maleOpt = optList.find((o) => /^l$/i.test(String(o.value)));
                    obj[f.name] = maleOpt ? maleOpt.value : "L";
                  } else {
                    obj[f.name] = sVal;
                  }
                } else {
                  obj[f.name] = sVal;
                }
              } else {
                obj[f.name] = String(val).trim();
              }
            }
            payload = obj;
          }

          if (!payload || Object.keys(payload).length === 0) {
            continue;
          }

          if (fixedValues) {
            Object.assign(payload, fixedValues);
          }

          
          const missingReq = importableFields.find(
            (f) => f.required && (payload![f.name] === undefined || payload![f.name] === null || payload![f.name] === ""),
          );
          if (missingReq) {
            fail++;
            errors.push(`Baris ${rowIdx + 2}: Kolom "${missingReq.label}" wajib diisi`);
            continue;
          }

          const res = await fetch(`/api/${storeKey}`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload),
          });
          if (res.ok) {
            ok++;
          } else {
            fail++;
            const errBody = await res.json().catch(() => ({} as any));
            errors.push(`Baris ${rowIdx + 2}: ${errBody.error || "Gagal menyimpan"}`);
          }
        } catch (err: any) {
          fail++;
          errors.push(`Baris ${rowIdx + 2}: ${err?.message || "Kesalahan tidak diketahui"}`);
        }
      }

      if (fail > 0) {
        toast.error(
          `Import selesai: ${ok} berhasil, ${fail} gagal.${errors.length ? ` (${errors[0]})` : ""}`,
        );
      } else {
        toast.success(`Import selesai: ${ok} data berhasil ditambahkan.`);
      }
      if (ok > 0) {
        await refreshData();
      }
    } catch (err: any) {
      toast.error(err?.message || "Gagal membaca file Excel/CSV.");
    } finally {
      setImporting(false);
      if (importFileRef.current) importFileRef.current.value = "";
    }
  };

  return (
    <div className='space-y-4'>
      <div className='flex flex-col gap-3 2xl:flex-row 2xl:items-start 2xl:justify-between'>
        <div className='flex min-w-0 flex-wrap items-center gap-2'>
          <div className='relative w-full min-w-0 sm:w-64'>
            <Search className='pointer-events-none absolute left-3 top-1/2 z-10 h-4 w-4 -translate-y-1/2 text-slate-400' />
            <input
              className='input !pl-10'
              placeholder='Cari...'
              value={q}
              onChange={(e) => setQ(e.target.value)}
            />
          </div>
          {monthField && (
            <div className='relative w-full min-w-0 sm:w-48'>
              <select
                className='input'
                value={monthValue}
                onChange={(e) => setMonthValue(e.target.value)}>
                <option value=''>Semua Bulan</option>
                {monthOptions.map((m) => (
                  <option key={m.value} value={m.value}>
                    {m.label}
                  </option>
                ))}
              </select>
            </div>
          )}
          {filters?.map((flt) => {
            const optionsField = flt.optionsFromField;
            const options = optionsField
              ? Array.from(
                  new Set(
                    rows
                      .map((row) => String(row[optionsField] ?? "").trim())
                      .filter(Boolean),
                  ),
                ).sort((a, b) =>
                  a.localeCompare(b, "id", {
                    numeric: true,
                    sensitivity: "base",
                  }),
                )
              : flt.options;

            return (
              <div key={flt.key} className='relative w-full min-w-0 sm:w-48'>
                <select
                  aria-label={flt.label || flt.placeholder || flt.key}
                  className='input'
                  value={flt.value}
                  onChange={(e) => flt.onChange(e.target.value)}>
                  <option value=''>
                    {flt.placeholder || `Semua ${flt.label || ""}`}
                  </option>
                  {options.map((o) => {
                    const opt = typeof o === "string" ? { label: o, value: o } : o;
                    return (
                      <option key={String(opt.value)} value={String(opt.value)}>
                        {opt.label}
                      </option>
                    );
                  })}
                </select>
              </div>
            );
          })}
        </div>

        <div className='flex w-full flex-wrap items-center gap-2 2xl:w-auto 2xl:max-w-[38rem] 2xl:justify-end'>
          {enableImport && (
            <>
              <button
                type='button'
                onClick={handleDownloadTemplate}
                className='inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 shadow-sm transition hover:bg-slate-50'
                title='Unduh Template Excel'>
                <FileDown className='h-4 w-4 text-slate-500' />
                <span>Template</span>
              </button>
              <label
                className='inline-flex shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-full border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-medium text-emerald-700 shadow-sm transition hover:bg-emerald-100'
                title='Import dari Excel / CSV'>
                <Upload className='h-4 w-4' />
                <span>{importing ? "Mengimpor..." : "Import"}</span>
                <input
                  ref={importFileRef}
                  type='file'
                  accept='.xlsx,.xls,.csv'
                  className='hidden'
                  onChange={handleImportExcel}
                  disabled={importing}
                />
              </label>
            </>
          )}
          {enableExport && (
            <button
              type='button'
              onClick={handleExportExcel}
              className='inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border border-blue-200 bg-blue-50 px-3.5 py-2 text-xs font-medium text-blue-700 shadow-sm transition hover:bg-blue-100'
              title='Export data ke Excel (.xlsx)'>
              <FileSpreadsheet className='h-4 w-4' />
              <span>Export Excel</span>
            </button>
          )}
          {enablePrint && (
            <button
              type='button'
              onClick={handlePrint}
              className='inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border border-slate-200 bg-slate-800 px-3.5 py-2 text-xs font-medium text-white shadow-sm transition hover:bg-slate-900'
              title='Cetak / Unduh PDF'>
              <Printer className='h-4 w-4' />
              <span>Cetak / PDF</span>
            </button>
          )}
          <button
            type='button'
            onClick={handleDeleteAll}
            disabled={loadingData || filtered.length === 0}
            className='inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border border-red-200 bg-red-50 px-3.5 py-2 text-xs font-medium text-red-700 shadow-sm transition hover:bg-red-100 disabled:cursor-not-allowed disabled:opacity-50'
            title='Hapus semua data di halaman ini'>
            <Trash2 className='h-4 w-4' />
            <span>Hapus Semua</span>
          </button>
          <button
            type='button'
            className='btn-primary shrink-0 whitespace-nowrap py-2 text-xs sm:text-sm'
            onClick={() => {
              setEditing({});
              setOpen(true);
            }}>
            <Plus className='h-4 w-4' /> Tambah
          </button>
        </div>
      </div>

      <div className='card overflow-hidden'>
        <div className='overflow-x-auto'>
          <table className='min-w-full divide-y divide-slate-100 text-sm'>
              <thead className='bg-slate-50 text-left text-xs uppercase tracking-wider text-slate-500'>
                <tr>
                  {showIndex && <th className='px-4 py-3'>No.</th>}
                  {fields.map((f) => (
                    <th key={f.name} className='px-4 py-3'>
                      {f.label}
                    </th>
                  ))}
                  <th className='px-4 py-3 text-right'>Aksi</th>
                </tr>
              </thead>
              <tbody className='divide-y divide-slate-100'>
                {loadingData ? (
                  <tr>
                    <td
                      className='px-4 py-10 text-center text-slate-400'
                      colSpan={fields.length + 1 + (showIndex ? 1 : 0)}>
                      <div className='flex items-center justify-center gap-2'>
                        <div className='h-4 w-4 animate-spin rounded-full border-2 border-slate-300 border-t-brand-600'></div>
                        Memuat data dari database...
                      </div>
                    </td>
                  </tr>
                 ) : filtered.length === 0 ? (
                  <tr>
                    <td
                      className='px-4 py-10 text-center text-slate-400'
                      colSpan={colSpan}>
                      Tidak ada data.
                    </td>
                  </tr>
                ) : (
                  paginatedItems.map((item, i) =>
                    item.type === "header" ? (
                      <tr key={`hdr-${i}`}>
                        <td
                          colSpan={colSpan}
                          className='bg-brand-50/70 px-4 py-2 text-xs font-semibold uppercase tracking-wider text-brand-700'>
                          {item.label}
                        </td>
                      </tr>
                    ) : (
                      (() => {
                        const r = item.r;
                        const idx = item.idx;
                        return (
                          <tr key={r[idKey]} className='hover:bg-slate-50/70'>
                            {showIndex && (
                              <td className='px-4 py-3 text-slate-700'>{idx + 1}</td>
                            )}
                            {fields.map((f) => {
                              
                              let displayValue = f.valueFromRow
                                ? f.valueFromRow(r)
                                : r[f.displayName ?? f.name];
                              if (f.format) {
                                displayValue = f.format(displayValue, r);
                              } else if (f.type === "date" && displayValue) {
                                displayValue = new Date(
                                  displayValue,
                                ).toLocaleDateString("id-ID", {
                                  day: "numeric",
                                  month: "short",
                                  year: "numeric",
                                });
                              }
                              return (
                                <td key={f.name} className='px-4 py-3 text-slate-700'>
                                  {f.render ? f.render(displayValue, r) : String(displayValue ?? "-")}
                                </td>
                              );
                            })}
                            <td className='px-4 py-3 text-right'>
                              <div className='inline-flex gap-1'>
                                <button
                                  onClick={() => {
                                    setEditing(r);
                                    setOpen(true);
                                  }}
                                  className='rounded-lg p-2 text-brand-600 hover:bg-brand-50'>
                                  <Pencil className='h-4 w-4' />
                                </button>
                                <button
                                  onClick={() => handleDelete(r[idKey])}
                                  className='rounded-lg p-2 text-red-600 hover:bg-red-50'>
                                  <Trash2 className='h-4 w-4' />
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })()
                    ),
                  )
                )}
            </tbody>
          </table>
        </div>
      </div>

      {renderItems.length > pageSize && (
        <div className='mt-2 flex justify-center'>
          <ConfigProvider
            theme={{
              token: {
                colorPrimary: "#16a34a",
                controlItemBgActive: "#16a34a",
                controlItemBgActiveHover: "#15803d",
                colorPrimaryHover: "#15803d",
                colorPrimaryBorder: "#16a34a",
              },
            }}
          >
            <Pagination
              current={currentPage}
              pageSize={pageSize}
              total={renderItems.length}
              onChange={(page) => setCurrentPage(page)}
              showSizeChanger={false}
              showQuickJumper={renderItems.length > 20}
              size="small"
            />
          </ConfigProvider>
        </div>
      )}

      {open && (
        <div
          className='fixed inset-0 z-50 grid place-items-center bg-slate-900/40 p-4'
          onClick={() => setOpen(false)}>
          <form
            onSubmit={onSubmit}
            onClick={(e) => e.stopPropagation()}
            className='w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl bg-white p-6 shadow-xl'>
          <h3 className='text-lg font-semibold text-slate-900'>
            {editing && editing[idKey] ? "Ubah Data" : "Tambah Data"}
          </h3>
            <div className='mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2'>
            {fields.filter((f) => !f.hideInForm).map((f) => {
              let defaultVal = f.valueFromRow && editing
                ? f.valueFromRow(editing) ?? ""
                : editing?.[f.name] ?? defaultValues?.[f.name] ?? "";
                if (f.type === "date" && defaultVal) {
                  defaultVal = new Date(defaultVal).toISOString().split("T")[0];
                }
                if (f.type === "time" && defaultVal) {
                  defaultVal = String(defaultVal).slice(0, 5);
                }

                return (
                  <div key={f.name}>
                    <label className='label'>{f.label}</label>
                    {f.type === "select" ? (
                      (() => {
                        const selectDefaultValue =
                          defaultVal === null || defaultVal === undefined
                            ? ""
                            : String(defaultVal);

                        return (
                          <>
                            <select
                              name={f.name}
                              defaultValue={selectDefaultValue}
                              className='input'
                              required={f.required}
                              onChange={(e) => {
                                setErrors((prev) => {
                                  const next = { ...prev };
                                  delete next[f.name];
                                  return next;
                                });
                                f.onSelectChange?.(
                                  e.target.value,
                                  e.currentTarget.form as HTMLFormElement,
                                );
                              }}>
                              <option value=''>-- pilih --</option>
                              {f.options?.map((o) => {
                                const option =
                                  typeof o === "string"
                                    ? { label: o, value: o }
                                    : o;

                                return (
                                  <option
                                    key={String(option.value)}
                                    value={String(option.value)}>
                                    {option.label}
                                  </option>
                                );
                              })}
                            </select>
                            {errors[f.name] && (
                              <span className='text-xs text-red-600 mt-1 block'>
                                {errors[f.name]}
                              </span>
                            )}
                          </>
                        );
                      })()
                    ) : (
                      <>
                        <input
                          name={f.name}
                          type={f.type === "number" ? "text" : f.type ?? "text"}
                          inputMode={f.type === "number" ? "decimal" : undefined}
                          defaultValue={defaultVal}
                          placeholder={f.placeholder}
                          className={
                            'input ' +
                            (liveErrors[f.name]?.invalid
                              ? 'border-red-500 focus:border-red-500 focus:ring-red-500/20'
                              : liveErrors[f.name]
                                ? 'border-emerald-500 focus:border-emerald-500 focus:ring-emerald-500/20'
                                : '')
                          }
                          required={f.required}
                          readOnly={f.readOnly}
                          onChange={(e) => {
                            const val = e.target.value;
                            setErrors((prev) => {
                              const next = { ...prev };
                              delete next[f.name];
                              return next;
                            });
                            
                            if (isNikField(f) || isHpField(f)) {
                              const minLen = getMinLength(f);
                              const trimmed = val.trim();
                              if (trimmed === '') {
                                setLiveErrors((p) => {
                                  const n = { ...p };
                                  delete n[f.name];
                                  return n;
                                });
                              } else if (trimmed.length < minLen) {
                                const fieldLabel = isNikField(f) ? 'NIK' : 'No HP';
                                setLiveErrors((p) => ({
                                  ...p,
                                  [f.name]: { invalid: true, msg: `${fieldLabel} kurang dari ${minLen}` },
                                }));
                              } else {
                                setLiveErrors((p) => {
                                  const n = { ...p };
                                  delete n[f.name];
                                  return n;
                                });
                              }
                            }
                            f.onInputChange?.(
                              val,
                              e.currentTarget.form as HTMLFormElement,
                            );
                          }}
                        />
                        {(errors[f.name] || liveErrors[f.name]?.msg) && (
                          <span className='text-xs text-red-600 mt-1 block'>
                            {errors[f.name] || liveErrors[f.name]?.msg}
                          </span>
                        )}
                      </>
                    )}
                  </div>
                );
              })}
            </div>
            <div className='mt-6 flex justify-end gap-2'>
              <button
                type='button'
                onClick={() => setOpen(false)}
                className='btn-ghost'>
                Batal
              </button>
              <button className='btn-primary'>Simpan</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
