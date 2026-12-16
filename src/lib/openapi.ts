export const allowedTables = [
  "balita",
  "ibu",
  "pertumbuhan",
  "imunisasi",
  "jadwal",
  "users_mobile",
  "users",
] as const;

export const openapiSpec = {
  openapi: "3.0.3",
  info: {
    title: "PosBunda API",
    version: "1.0.0",
    description:
      "Dokumentasi API untuk aplikasi admin PosBunda — layanan data kesehatan balita, ibu, pertumbuhan, imunisasi, jadwal posyandu, dan autentikasi kader/admin.",
    contact: {
      name: "PosBunda",
      url: "https://posbunda.example/id",
    },
    license: {
      name: "Private",
    },
  },
  servers: [
    {
      url: "/",
      description: "Server lokal (Next.js dev/prod)",
    },
  ],
  tags: [
    { name: "Tabel", description: "CRUD generik berdasarkan nama tabel" },
    { name: "Jadwal", description: "Manajemen jadwal kegiatan posyandu" },
    { name: "Auth", description: "Autentikasi & otorisasi" },
  ],
  paths: {
    "/api/{tabel}": {
      get: {
        tags: ["Tabel"],
        summary: "Ambil seluruh data dari tabel",
        description:
          "Mengembalikan daftar record dari tabel yang diizinkan, diurutkan berdasarkan id terbaru. Untuk tabel `balita`, dilakukan LEFT JOIN ke `users_mobile` sehingga field `nama_orang_tua` ikut disertakan.",
        parameters: [
          {
            name: "tabel",
            in: "path",
            required: true,
            description: `Nama tabel yang diizinkan: ${allowedTables.join(", ")}`,
            schema: { type: "string", enum: [...allowedTables] },
          },
        ],
        responses: {
          "200": {
            description: "Daftar record (array of objects)",
            content: {
              "application/json": {
                schema: { type: "array", items: { type: "object" } },
              },
            },
          },
          "404": {
            description: "Tabel tidak ditemukan",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/Error" },
              },
            },
          },
          "500": {
            description: "Kesalahan server",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/Error" },
              },
            },
          },
        },
      },
      post: {
        tags: ["Tabel"],
        summary: "Tambah atau perbarui data pada tabel",
        description:
          "Jika `id` diberikan, melakukan UPDATE; jika tidak, melakukan INSERT. Field `nama_orang_tua` akan diabaikan saat penyimpanan. Untuk tabel `users`, password akan di-hash secara otomatis (scrypt + salt).",
        parameters: [
          {
            name: "tabel",
            in: "path",
            required: true,
            schema: { type: "string", enum: [...allowedTables] },
          },
        ],
        requestBody: {
          required: true,
          description: "Field bebas sesuai kolom tabel. `id` opsional.",
          content: {
            "application/json": {
              schema: { type: "object", additionalProperties: true },
              example: { id: 1, nama: "Budi", status: "aktif" },
            },
          },
        },
        responses: {
          "200": {
            description: "Berhasil disimpan",
            content: {
              "application/json": {
                schema: {
                  oneOf: [
                    { $ref: "#/components/schemas/SuccessMessage" },
                    { $ref: "#/components/schemas/Created" },
                  ],
                },
              },
            },
          },
          "400": {
            description: "Data kosong",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/Error" },
              },
            },
          },
          "404": {
            description: "Tabel tidak ditemukan",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/Error" },
              },
            },
          },
          "500": {
            description: "Kesalahan server",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/Error" },
              },
            },
          },
        },
      },
      delete: {
        tags: ["Tabel"],
        summary: "Hapus data berdasarkan id",
        parameters: [
          {
            name: "tabel",
            in: "path",
            required: true,
            schema: { type: "string", enum: [...allowedTables] },
          },
          {
            name: "id",
            in: "query",
            required: true,
            description: "ID record yang akan dihapus",
            schema: { type: "string" },
          },
        ],
        responses: {
          "200": {
            description: "Berhasil dihapus",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/SuccessMessage" },
              },
            },
          },
          "400": {
            description: "ID dibutuhkan",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/Error" },
              },
            },
          },
          "404": {
            description: "Tabel tidak ditemukan",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/Error" },
              },
            },
          },
          "500": {
            description: "Kesalahan server",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/Error" },
              },
            },
          },
        },
      },
    },
    "/api/jadwal": {
      get: {
        tags: ["Jadwal"],
        summary: "Ambil seluruh jadwal kegiatan",
        responses: {
          "200": {
            description: "Daftar jadwal",
            content: {
              "application/json": {
                schema: { type: "array", items: { type: "object" } },
              },
            },
          },
          "500": {
            description: "Kesalahan server",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/Error" },
              },
            },
          },
        },
      },
      post: {
        tags: ["Jadwal"],
        summary: "Tambah atau perbarui jadwal",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                properties: {
                  id: { type: "integer", description: "Kosongkan untuk INSERT" },
                  nama_kegiatan: { type: "string" },
                  tanggal: { type: "string", format: "date" },
                  jam: { type: "string" },
                  lokasi: { type: "string" },
                },
                additionalProperties: true,
              },
              example: {
                nama_kegiatan: "Posyandu Rutin",
                tanggal: "2026-07-20",
                jam: "08:00",
                lokasi: "Balai Desa",
              },
            },
          },
        },
        responses: {
          "200": {
            description: "Berhasil disimpan",
            content: {
              "application/json": {
                schema: {
                  oneOf: [
                    { $ref: "#/components/schemas/SuccessMessage" },
                    { $ref: "#/components/schemas/Created" },
                  ],
                },
              },
            },
          },
          "400": {
            description: "Data kosong",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/Error" },
              },
            },
          },
          "500": {
            description: "Kesalahan server",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/Error" },
              },
            },
          },
        },
      },
      delete: {
        tags: ["Jadwal"],
        summary: "Hapus jadwal berdasarkan id",
        parameters: [
          {
            name: "id",
            in: "query",
            required: true,
            schema: { type: "string" },
          },
        ],
        responses: {
          "200": {
            description: "Berhasil dihapus",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/SuccessMessage" },
              },
            },
          },
          "400": {
            description: "ID dibutuhkan",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/Error" },
              },
            },
          },
          "500": {
            description: "Kesalahan server",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/Error" },
              },
            },
          },
        },
      },
    },
    "/api/login": {
      post: {
        tags: ["Auth"],
        summary: "Autentikasi admin/kader",
        description:
          "Memverifikasi username & password (scrypt) dan mengembalikan data user tanpa field password.",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: { $ref: "#/components/schemas/LoginRequest" },
              example: { username: "admin", password: "rahasia" },
            },
          },
        },
        responses: {
          "200": {
            description: "Login berhasil",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/LoginSuccess" },
              },
            },
          },
          "400": {
            description: "Username/password wajib diisi",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/Error" },
              },
            },
          },
          "401": {
            description: "Username atau password salah",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/Error" },
              },
            },
          },
          "500": {
            description: "Kesalahan server",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/Error" },
              },
            },
          },
        },
      },
    },
  },
  components: {
    schemas: {
      Error: {
        type: "object",
        properties: {
          error: { type: "string" },
        },
      },
      SuccessMessage: {
        type: "object",
        properties: {
          message: { type: "string" },
        },
      },
      Created: {
        type: "object",
        properties: {
          message: { type: "string" },
          id: { type: "integer" },
        },
      },
      LoginRequest: {
        type: "object",
        required: ["username", "password"],
        properties: {
          username: { type: "string" },
          password: { type: "string" },
        },
      },
      LoginSuccess: {
        type: "object",
        properties: {
          user: { type: "object", additionalProperties: true },
        },
      },
    },
  },
};
