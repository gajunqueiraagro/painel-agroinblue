import * as React from "react";

import { cn } from "@/lib/utils";

/**
 * AUTOPREENCHER DO NAVEGADOR (Chat 29/11 11:09, Financeiro do NJ: o filtro Produto abria com um e-mail salvo no Chrome). Uma página com campo
 * de SENHA vira "formulário de login" para o Chrome, que despeja o usuário salvo no campo de texto antes dela. Por isso, em TODO campo da casa:
 *   · senha sem pedido próprio (ou com "off", que o Chrome ignora em senha) = "new-password" (nunca "a senha de entrar");
 *   · texto sem pedido próprio = "off" e um `name` próprio (o Chrome adivinha "usuário" pelo name/id vazio).
 * Quem QUER o autopreencher (a tela de entrar) diz o seu `autoComplete` e ele vale.
 */
export function autoCompleteDoCampo(type: string | undefined, pedido: string | undefined): string {
  if (type === 'password') return !pedido || pedido === 'off' ? 'new-password' : pedido;
  return pedido ?? 'off';
}

const Input = React.forwardRef<HTMLInputElement, React.ComponentProps<"input">>(
  ({ className, type, autoComplete, name, ...props }, ref) => {
    const id = React.useId();
    return (
      <input
        type={type}
        autoComplete={autoCompleteDoCampo(type, autoComplete)}
        name={name ?? `campo${id.replace(/[^a-zA-Z0-9]/g, '')}`}
        data-lpignore={autoComplete ? undefined : 'true'}
        data-1p-ignore={autoComplete ? undefined : 'true'}
        autoCorrect="off"
        autoCapitalize="none"
        spellCheck={false}
        className={cn(
          "flex h-8 w-full rounded-md border border-input bg-background px-2.5 py-1.5 text-[12px] ring-offset-background file:border-0 file:bg-transparent file:text-[11px] file:font-medium file:text-foreground placeholder:text-muted-foreground/60 placeholder:text-[11px] placeholder:italic focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50",
          className,
        )}
        ref={ref}
        {...props}
      />
    );
  },
);
Input.displayName = "Input";

export { Input };
