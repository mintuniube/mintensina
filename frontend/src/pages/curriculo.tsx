import { ASSISTENTE_NOME, Chat } from "@/components/curriculo/chat";
import { ComoFunciona, Relatorio } from "@/components/curriculo/relatorio";
import { useConversa } from "@/components/curriculo/use-conversa";

export default function CurriculoPage() {
  const conversa = useConversa(ASSISTENTE_NOME);
  const { resultado } = conversa.estado;

  return (
    <>
      {/* Faixa do título */}
      <section className="bg-[linear-gradient(180deg,#0c0320_0%,#1a0538_100%)]">
        <div className="container-mint max-w-[1008px] pt-8 pb-14 md:pt-12 md:pb-16">
          <p className="eyebrow">Carreira</p>
          <h1 className="display-lg mt-4">
            <span className="block">Seu currículo pronto</span>
            <span className="text-gradient block pb-1">para a vaga certa</span>
          </h1>
          <p className="mt-6 max-w-xl text-[17px] leading-relaxed font-medium text-[#cfc3ea]">
            Cole seu currículo e a descrição de uma vaga. A {ASSISTENTE_NOME} mostra o que já combina, o que falta e como adaptar cada trecho.
          </p>
        </div>
      </section>

      <section className="bg-deep">
        <div className="container-mint grid max-w-[1008px] items-start gap-8 py-12 md:py-14 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <Chat conversa={conversa} />
          </div>
          <div className="lg:sticky lg:top-24 lg:col-span-5">
            {resultado ? <Relatorio resultado={resultado} trechos={conversa.estado.trechos} /> : <ComoFunciona />}
          </div>
        </div>
      </section>
    </>
  );
}
