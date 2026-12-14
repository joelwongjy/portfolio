import Head from "next/head";
import Image from "next/image";
import Link from "next/link";

import { organisationToLogo } from "@/constants/logos";
import { aboutMe } from "@/data/aboutMe";
import { hero } from "@/data/hero";
import { GITHUB, jobs, orgName, projects } from "@/data/portfolio";
import { skills } from "@/data/skills";
import { teachingExperience } from "@/data/teachingExperience";
import portrait from "@/public/hero.jpg";

export default function Classic() {
  return (
    <main className="mx-auto max-w-2xl space-y-12 px-6 py-12 text-slate-800 [&_a]:underline [&_a]:underline-offset-4 [&_h2]:mb-5 [&_h2]:text-2xl [&_h2]:font-extrabold">
      <Head>
        <title>Joel Wong · Frontend Engineer</title>
      </Head>
      <header className="space-y-4">
        <Link href="/">← Coast drive</Link>
        <Image src={portrait} alt="Joel Wong" className="h-56 w-full rounded-2xl object-cover" priority />
        <h1 className="text-4xl font-extrabold">
          {hero.firstName} {hero.lastName}
        </h1>
        <p className="font-bold">{hero.body} · Singapore</p>
        {aboutMe.body.map((text) => (
          <p key={text}>{text}</p>
        ))}
        <nav className="flex gap-5">
          <a href={hero.resumeLink}>Résumé</a>
          <a href={GITHUB}>GitHub</a>
        </nav>
      </header>
      <section>
        <h2>Experience</h2>
        {[...jobs, teachingExperience].map((job) => (
          <article className="space-y-1 border-t py-4" key={job.organisation + job.start}>
            <Image src={organisationToLogo[job.organisation]} alt="" className="mb-3 h-6 w-auto" unoptimized />
            <h3 className="font-bold">
              <a href={job.organisationLink}>{orgName(job.organisation)}</a> · {job.title}
            </h3>
            <p className="text-sm text-slate-500">
              {job.start} — {job.end}
            </p>
            {job.points.map((text) => (
              <p key={text}>{text}</p>
            ))}
          </article>
        ))}
      </section>
      <section>
        <h2>Projects</h2>
        {projects.map((project) => (
          <article className="space-y-2 border-t py-4" key={project.title}>
            <h3 className="font-bold">{project.title}</h3>
            <p>{project.description}</p>
            <div className="flex gap-4">
              {project.primaryLink && <a href={project.primaryLink}>{project.primaryMessage}</a>}
              {project.secondaryLink && <a href={project.secondaryLink}>{project.secondaryMessage}</a>}
            </div>
          </article>
        ))}
      </section>
      <section>
        <h2>{skills.title}</h2>
        {skills.sections.map(({ title, skills }) => (
          <p key={title} className="mb-2">
            <b>{title}</b> · {skills.join(", ")}
          </p>
        ))}
      </section>
    </main>
  );
}
