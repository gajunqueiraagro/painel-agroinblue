import type { Config } from "tailwindcss";

export default {
  darkMode: ["class"],
  content: ["./pages/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}", "./app/**/*.{ts,tsx}", "./src/**/*.{ts,tsx}"],
  prefix: "",
  theme: {
    container: {
      center: true,
      padding: "1rem",
      screens: {
        "2xl": "1400px",
      },
    },
    extend: {
      colors: {
        border: "hsl(var(--border))",
        input: "hsl(var(--input))",
        ring: "hsl(var(--ring))",
        background: "hsl(var(--background))",
        corpo: "hsl(var(--corpo))",
        navy: "hsl(var(--navy))",
        /* MARCA-PADRAO-01 — os tokens da marca (src/index.css, `--marca-*`), sem repintar nada. */
        marca: {
          "azul-marinho": "var(--marca-azul-marinho)",
          "azul-profundo": "var(--marca-azul-profundo)",
          "azul-faixa": "var(--marca-azul-faixa)",
          "azul-sistema": "var(--marca-azul-sistema)",
          azul: "var(--marca-azul)",
          "azul-sobre-claro": "var(--marca-azul-sobre-claro)",
          dourado: "var(--marca-dourado)",
          "dourado-sobre-claro": "var(--marca-dourado-sobre-claro)",
          papel: "var(--marca-papel)",
          linha: "var(--marca-linha)",
          "texto-2-escuro": "var(--marca-texto-2-escuro)",
          "texto-2-claro": "var(--marca-texto-2-claro)",
          verde: "var(--marca-verde)",
          vermelho: "var(--marca-vermelho)",
        },
        "mes-aberto": "hsl(var(--mes-aberto))",
        foreground: "hsl(var(--foreground))",
        /* UI-CLEAN-01 (D1): cabeçalho/rodapé de tabela */
        "tabela-cab": "hsl(var(--tabela-cabecalho))",
        primary: {
          DEFAULT: "hsl(var(--primary))",
          foreground: "hsl(var(--primary-foreground))",
        },
        secondary: {
          DEFAULT: "hsl(var(--secondary))",
          foreground: "hsl(var(--secondary-foreground))",
        },
        destructive: {
          DEFAULT: "hsl(var(--destructive))",
          foreground: "hsl(var(--destructive-foreground))",
        },
        warning: {
          DEFAULT: "hsl(var(--warning))",
          foreground: "hsl(var(--warning-foreground))",
        },
        success: {
          DEFAULT: "hsl(var(--success))",
          foreground: "hsl(var(--success-foreground))",
        },
        cta: {
          DEFAULT: "hsl(var(--cta))",
          foreground: "hsl(var(--cta-foreground))",
          hover: "hsl(var(--cta-hover))",
        },
        /* O verde de AÇÃO — ver a nota do token em index.css. Não confundir com `cta` (amarelo
           no AGRO) nem com `success` (verde-grama, semântico de valor positivo). */
        acao: {
          DEFAULT: "hsl(var(--acao))",
          foreground: "hsl(var(--acao-foreground))",
          hover: "hsl(var(--acao-hover))",
        },
        meta: {
          DEFAULT: "hsl(var(--meta))",
          foreground: "hsl(var(--meta-foreground))",
        },
        patrimonial: "hsl(var(--patrimonial))",
        muted: {
          DEFAULT: "hsl(var(--muted))",
          foreground: "hsl(var(--muted-foreground))",
        },
        accent: {
          DEFAULT: "hsl(var(--accent))",
          foreground: "hsl(var(--accent-foreground))",
        },
        popover: {
          DEFAULT: "hsl(var(--popover))",
          foreground: "hsl(var(--popover-foreground))",
        },
        card: {
          DEFAULT: "hsl(var(--card))",
          foreground: "hsl(var(--card-foreground))",
        },
        sidebar: {
          DEFAULT: "hsl(var(--sidebar-background))",
          foreground: "hsl(var(--sidebar-foreground))",
          primary: "hsl(var(--sidebar-primary))",
          "primary-foreground": "hsl(var(--sidebar-primary-foreground))",
          accent: "hsl(var(--sidebar-accent))",
          "accent-foreground": "hsl(var(--sidebar-accent-foreground))",
          border: "hsl(var(--sidebar-border))",
          ring: "hsl(var(--sidebar-ring))",
        },
      },
      fontFamily: {
        sans: ['"Inter"', 'sans-serif'],
      },
      borderRadius: {
        lg: "var(--radius)",
        md: "calc(var(--radius) - 2px)",
        sm: "calc(var(--radius) - 4px)",
      },
      keyframes: {
        "accordion-down": {
          from: { height: "0" },
          to: { height: "var(--radix-accordion-content-height)" },
        },
        "accordion-up": {
          from: { height: "var(--radix-accordion-content-height)" },
          to: { height: "0" },
        },
        "fade-in": {
          from: { opacity: "0", transform: "translateY(8px)" },
          to: { opacity: "1", transform: "translateY(0)" },
        },
      },
      animation: {
        "accordion-down": "accordion-down 0.2s ease-out",
        "accordion-up": "accordion-up 0.2s ease-out",
        "fade-in": "fade-in 0.3s ease-out",
      },
    },
  },
  plugins: [require("tailwindcss-animate")],
} satisfies Config;
