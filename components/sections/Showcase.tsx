"use client";

import Image from "next/image";
import { SectionReveal, StaggerGroup, StaggerItem } from "@/components/ui/SectionReveal";

interface Card {
  src: string;
  title: string;
  desc: string;
}

const CARDS: Card[] = [
  { src: "/img/screens/receipts.webp", title: "Шаблоны чеков", desc: "Настройте внешний вид чека под ваш бренд" },
  { src: "/img/screens/cashier.webp", title: "Интерфейс кассира", desc: "Поиск, весовой товар, скидки и продажа в пару касаний" },
  { src: "/img/screens/accounts.webp", title: "Счета и кассы", desc: "Остатки на счетах и в кассах всех магазинов" },
];

export function Showcase() {
  return (
    <section className="section bg-gray" data-screen-label="Showcase">
      <div className="wrap">
        <SectionReveal className="head-center">
          <h2 className="h2">Всё, что нужно для работы</h2>
          <p className="lead">
            От настройки чеков до контроля касс — всё в одной системе
          </p>
        </SectionReveal>

        <StaggerGroup className="showcase">
          {CARDS.map((c) => (
            <StaggerItem key={c.title} hover>
              <div className="sc-card">
                <div className="sc-img">
                  <Image src={c.src} alt={c.title} width={1800} height={974} />
                </div>
                <div className="sc-body">
                  <h3>{c.title}</h3>
                  <p>{c.desc}</p>
                </div>
              </div>
            </StaggerItem>
          ))}
        </StaggerGroup>
      </div>
    </section>
  );
}
