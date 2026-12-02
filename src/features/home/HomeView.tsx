import Image from "next/image";
import Link from "next/link";
import styles from "./home.module.css";

const navigation = [
  { href: "#about", label: "About" },
  { href: "#lab", label: "Lab" },
  { href: "#essences", label: "Essences" },
  { href: "#create", label: "Create" },
];

export function HomeView() {
  return (
    <>
      <section className={styles.hero} aria-labelledby="home-title" data-scroll-hero>
        <div className={styles.heroPicture}>
          <Image
            src="/eon-home/hero-flower-lavender.webp"
            alt="검은 배경에 은은하게 빛나는 투명한 보랏빛 꽃"
            fill
            unoptimized
            loading="eager"
            fetchPriority="high"
          />
          <canvas aria-hidden="true" />
        </div>
        <div className={styles.heroCopy}>
          <h1 id="home-title" className={styles.serif} lang="en">
            Where the<br />Impossible<br /><em>Blooms.</em>
          </h1>
          <p>존재하지 않는 자연에서, 새로운 향의 가능성이 피어납니다.</p>
        </div>
      </section>

      <section id="about" className={`${styles.shell} ${styles.about}`} aria-labelledby="about-title">
        <p className={styles.sectionLabel} lang="en">About EON</p>
        <div className={styles.aboutGrid}>
          <h2 id="about-title" className={styles.serif} data-scroll-reveal="copy" lang="en">
            Beyond Nature,<br /><em>Beyond Scent.</em>
          </h2>
          <div className={styles.copy} data-scroll-reveal="copy">
            <p>자연의 경계를 넘어, 향의 새로운 가능성을 탐구하다.</p>
            <p>
              EON은 현실에 존재하지 않는 식물을 디지털 환경에서 배양하고,<br />
              그 안에서 새로운 향의 가능성을 연구하는 미래형 퍼스널 향수 브랜드입니다.
            </p>
            <p>우리는 자연을 그대로 재현하는 대신, 상상 속에서만 존재할 수 있는 식물을 만들어냅니다. 그리고 그 식물에서 발견한 향을 통해, 각자의 취향과 감각이 담긴 새로운 향수 경험을 제안합니다.</p>
          </div>
        </div>
      </section>

      <section id="lab" className={`${styles.shell} ${styles.lab}`} aria-labelledby="lab-title">
        <p className={styles.sectionLabel} lang="en">Digital Botanical Lab</p>
        <h2 id="lab-title" className={styles.serif} data-scroll-reveal="copy" lang="en">
          A Laboratory of<br /><em>Imaginary Nature.</em>
        </h2>
        <figure className={styles.labVisual} data-scroll-reveal="rise">
          <Image
            src="/eon-home/botanical-lab-hd.webp"
            alt="미래적인 연구소의 원형 배양 챔버에서 발광하는 가상의 식물"
            fill
            unoptimized
          />
        </figure>
        <div className={styles.labMeta}>
          <div className={styles.copy} data-scroll-reveal="copy">
            <p className={styles.lead}>존재하지 않는 식물을 연구하는 디지털 식물 연구소.</p>
            <p>자연의 형태와 물성에 대한 새로운 상상에서 EON의 연구는 시작됩니다.</p>
          </div>
          <div className={styles.copy} data-scroll-reveal="copy">
            <p>얼음처럼 결정화되는 꽃, 액체처럼 흐르는 꽃, 금속처럼 빛나는 꽃, 불꽃처럼 피어나는 꽃.</p>
            <p>EON의 디지털 연구소에서는 현실의 생물학적 한계를 벗어난 식물들이 각기 다른 물성과 특성을 가지고 배양됩니다.</p>
            <p>이곳의 자연은 완성된 것이 아닙니다. 새로운 식물은 지금 이 순간에도 끊임없이 연구되고 개발되고 있습니다.</p>
          </div>
        </div>
      </section>

      <section id="essences" className={styles.essences} aria-labelledby="essences-label essences-title">
        <div className={`${styles.shell} ${styles.essenceGrid}`}>
          <header className={styles.essenceHeading} data-scroll-reveal="copy">
            <p id="essences-label" className={styles.sectionLabel} lang="en">Essence Discovery</p>
            <h2 id="essences-title" className={styles.serif} lang="en">
              From Imaginary Flora to <em>Infinite Scents.</em>
            </h2>
            <p className={styles.lead}>가상의 식물에서 발견한, 새로운 향의 세계.</p>
          </header>
          <div className={`${styles.copy} ${styles.essenceCopy}`} data-scroll-reveal="copy">
            <p>EON의 가상 식물은 저마다 고유한 특성과 향의 가능성을 품고 있습니다.</p>
            <p>디지털 연구소는 각 식물의 서로 다른 조직과 특성을 연구하여 다섯 가지 향료를 개발합니다.</p>
            <p>현재까지 배양된 식물은 총 10종. 이 식물들로부터 발견한 50종의 향료가 EON의 라이브러리에 기록되어 있습니다.</p>
            <p>이 연구는 여기서 끝나지 않습니다. 새로운 식물이 개발될 때마다 향의 세계 또한 계속 확장됩니다.</p>
          </div>
          <div className={styles.counts} data-scroll-reveal="copy" lang="en">
            <p><strong>10</strong> <span>Species</span></p>
            <p><strong>50</strong> <span>Essences</span></p>
          </div>
        </div>
      </section>

      <section id="create" className={styles.create} aria-labelledby="create-title">
        <div className={`${styles.shell} ${styles.createGrid}`}>
          <div className={styles.createCopy} data-scroll-reveal="copy">
            <p className={styles.sectionLabel} lang="en">Create Your Scent</p>
            <h2 id="create-title" className={styles.serif} lang="en">
              <em>Your Essence.</em><br />Your Creation.
            </h2>
            <div className={styles.copy}>
              <p>당신의 취향으로 완성되는 단 하나의 향.</p>
              <p>EON이 발견한 50종의 향료 중, 마음에 드는 향을 자유롭게 선택해 보세요.</p>
              <p>부드러운 꽃향부터 산뜻한 과일향, 따뜻한 우디 향까지. 서로 다른 식물에서 발견한 향료들이 당신의 취향에 따라 하나의 향으로 연결됩니다.</p>
              <p>EON의 AI 조향 시스템은 선택한 향료를 분석하여 새로운 향의 조합을 제안하고, 각 향료의 특성과 디자인 데이터를 바탕으로 당신만의 향수병을 생성합니다.</p>
              <p>향을 선택하는 순간, 세상에 하나뿐인 당신의 향수가 시작됩니다.</p>
            </div>
          </div>
          <div className={styles.bottle} data-scroll-reveal="rise">
            <Image
              src="/eon-home/perfume-lavender-cutout.webp"
              alt="보랏빛 액체를 담은 곡선형 유리 향수병"
              width={715}
              height={822}
              unoptimized
            />
          </div>
        </div>
      </section>
    </>
  );
}

export function HomeFooter() {
  return (
    <footer className={styles.footer} lang="en">
      <p>Digital Botanical Perfumery</p>
      <nav className={styles.footerNavigation} aria-label="하단 메뉴">
        {navigation.map(({ href, label }) => <Link key={href} href={href}>{label}</Link>)}
      </nav>
    </footer>
  );
}
