import React, { useState } from 'react';
import {
  Briefcase,
  Download,
  Eye,
  FolderGit2,
  GraduationCap,
  LayoutTemplate,
  Plus,
  Printer,
  Trash2,
  User,
  Wrench,
} from 'lucide-react';
import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import { PageHeader } from '../../components/common/PageHeader';
import { FormField, inputClassName } from '../../components/common/FormField';
import { useLocalStorage } from '../../hooks/useLocalStorage';
import { downloadBlob } from '../../utils/format';
import { useAppData } from '../../contexts/AppDataContext';
import { useToast } from '../../contexts/ToastContext';

interface EducationEntry {
  id: string;
  school: string;
  degree: string;
  period: string;
  details: string;
}

interface ExperienceEntry {
  id: string;
  company: string;
  role: string;
  period: string;
  summary: string;
}

interface ProjectEntry {
  id: string;
  name: string;
  tech: string;
  description: string;
}

interface ResumeData {
  fullName: string;
  title: string;
  email: string;
  phone: string;
  location: string;
  website: string;
  summary: string;
  education: EducationEntry[];
  experience: ExperienceEntry[];
  skills: string[];
  projects: ProjectEntry[];
}

type ResumeTemplateId = 'modern' | 'classic' | 'minimal';

const INITIAL_RESUME: ResumeData = {
  fullName: 'Alex Morgan',
  title: 'Senior Frontend Engineer',
  email: 'alex.morgan@example.com',
  phone: '+1 (555) 234-8910',
  location: 'San Francisco, CA',
  website: 'github.com/alexmorgan',
  summary:
    'Product-focused frontend engineer with 6+ years building high-performance React, TypeScript, and Telegram Mini App experiences.',
  education: [
    {
      id: 'edu-1',
      school: 'University of California, Berkeley',
      degree: 'B.S. in Computer Science',
      period: '2016 – 2020',
      details: 'Dean’s Honors List, Distributed Systems & HCI focus',
    },
  ],
  experience: [
    {
      id: 'exp-1',
      company: 'NovaCloud Systems',
      role: 'Senior Frontend Engineer',
      period: '2022 – Present',
      summary:
        'Architected design system in React + Tailwind CSS, cutting bundle size by 34% and improving Core Web Vitals.',
    },
    {
      id: 'exp-2',
      company: 'Pulse Analytics',
      role: 'Frontend Developer',
      period: '2020 – 2022',
      summary:
        'Built interactive analytics dashboards and PDF export pipelines serving 45k monthly active users.',
    },
  ],
  skills: ['React', 'TypeScript', 'Tailwind CSS', 'Node.js', 'GraphQL', 'UI/UX Systems'],
  projects: [
    {
      id: 'prj-1',
      name: 'MEGA TOOLS Mini App',
      tech: 'React, Vite, pdf-lib, Telegram SDK',
      description: 'Client-side productivity suite with zero-upload PDF, image, and scientific utilities.',
    },
  ],
};

function safePdfText(text: string): string {
  return text.replace(/[^\x20-\x7E\u2013\u2014\u2022\xA0-\xFF]/g, '-');
}

function wrapLines(text: string, maxChars: number): string[] {
  const words = safePdfText(text).split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let line = '';
  for (const word of words) {
    if ((line + ' ' + word).trim().length > maxChars) {
      if (line) lines.push(line);
      line = word;
    } else {
      line = (line + ' ' + word).trim();
    }
  }
  if (line) lines.push(line);
  return lines;
}

async function generateResumePdf(data: ResumeData, template: ResumeTemplateId): Promise<Blob> {
  const doc = await PDFDocument.create();
  let page = doc.addPage([595.28, 841.89]); // A4
  const fontRegular = await doc.embedFont(StandardFonts.Helvetica);
  const fontBold = await doc.embedFont(StandardFonts.HelveticaBold);
  const margin = 44;
  let y = 795;

  const accent =
    template === 'modern'
      ? rgb(0.49, 0.23, 0.93)
      : template === 'classic'
      ? rgb(0.15, 0.39, 0.92)
      : rgb(0.08, 0.12, 0.2);

  const ensureSpace = (needed = 40) => {
    if (y - needed < margin) {
      page = doc.addPage([595.28, 841.89]);
      y = 795;
    }
  };

  if (template === 'modern') {
    page.drawRectangle({ x: 0, y: 745, width: 595.28, height: 97, color: accent });
    page.drawText(safePdfText(data.fullName || 'Your Name'), {
      x: margin,
      y: 798,
      size: 22,
      font: fontBold,
      color: rgb(1, 1, 1),
    });
    page.drawText(safePdfText(data.title || ''), {
      x: margin,
      y: 777,
      size: 11,
      font: fontRegular,
      color: rgb(0.92, 0.92, 1),
    });
    const contactLine = safePdfText(
      [data.email, data.phone, data.location, data.website].filter(Boolean).join('  •  ')
    );
    page.drawText(contactLine, {
      x: margin,
      y: 758,
      size: 9,
      font: fontRegular,
      color: rgb(0.88, 0.9, 1),
    });
    y = 718;
  } else {
    page.drawText(safePdfText(data.fullName || 'Your Name'), {
      x: margin,
      y,
      size: 22,
      font: fontBold,
      color: rgb(0.07, 0.1, 0.17),
    });
    y -= 18;
    page.drawText(safePdfText(data.title || ''), { x: margin, y, size: 12, font: fontBold, color: accent });
    y -= 15;
    const contactLine = safePdfText(
      [data.email, data.phone, data.location, data.website].filter(Boolean).join('  •  ')
    );
    page.drawText(contactLine, {
      x: margin,
      y,
      size: 9,
      font: fontRegular,
      color: rgb(0.35, 0.4, 0.48),
    });
    y -= 12;
    page.drawLine({
      start: { x: margin, y },
      end: { x: 595.28 - margin, y },
      thickness: 1.2,
      color: accent,
    });
    y -= 22;
  }

  const drawSectionHeading = (label: string) => {
    ensureSpace(44);
    page.drawText(label.toUpperCase(), {
      x: margin,
      y,
      size: 10.5,
      font: fontBold,
      color: accent,
    });
    y -= 6;
    page.drawLine({
      start: { x: margin, y },
      end: { x: 595.28 - margin, y },
      thickness: 0.6,
      color: rgb(0.84, 0.87, 0.92),
    });
    y -= 14;
  };

  if (data.summary.trim()) {
    drawSectionHeading('Summary');
    for (const ln of wrapLines(data.summary, 92)) {
      ensureSpace(16);
      page.drawText(ln, { x: margin, y, size: 10, font: fontRegular, color: rgb(0.2, 0.25, 0.33) });
      y -= 14;
    }
    y -= 8;
  }

  if (data.experience.length > 0) {
    drawSectionHeading('Experience');
    for (const exp of data.experience) {
      ensureSpace(48);
      const safeExpPeriod = safePdfText(exp.period);
      page.drawText(safePdfText(`${exp.role} — ${exp.company}`), {
        x: margin,
        y,
        size: 10.5,
        font: fontBold,
        color: rgb(0.08, 0.11, 0.18),
      });
      page.drawText(safeExpPeriod, {
        x: 595.28 - margin - fontRegular.widthOfTextAtSize(safeExpPeriod, 9),
        y,
        size: 9,
        font: fontRegular,
        color: rgb(0.45, 0.5, 0.58),
      });
      y -= 14;
      for (const ln of wrapLines(exp.summary, 92)) {
        ensureSpace(15);
        page.drawText(ln, {
          x: margin,
          y,
          size: 9.5,
          font: fontRegular,
          color: rgb(0.25, 0.3, 0.38),
        });
        y -= 13;
      }
      y -= 8;
    }
  }

  if (data.education.length > 0) {
    drawSectionHeading('Education');
    for (const edu of data.education) {
      ensureSpace(40);
      const safeEduPeriod = safePdfText(edu.period);
      page.drawText(safePdfText(`${edu.degree} — ${edu.school}`), {
        x: margin,
        y,
        size: 10.5,
        font: fontBold,
        color: rgb(0.08, 0.11, 0.18),
      });
      page.drawText(safeEduPeriod, {
        x: 595.28 - margin - fontRegular.widthOfTextAtSize(safeEduPeriod, 9),
        y,
        size: 9,
        font: fontRegular,
        color: rgb(0.45, 0.5, 0.58),
      });
      y -= 14;
      if (edu.details) {
        for (const ln of wrapLines(edu.details, 92)) {
          page.drawText(ln, {
            x: margin,
            y,
            size: 9.5,
            font: fontRegular,
            color: rgb(0.3, 0.35, 0.42),
          });
          y -= 13;
        }
      }
      y -= 6;
    }
  }

  if (data.projects.length > 0) {
    drawSectionHeading('Projects');
    for (const prj of data.projects) {
      ensureSpace(40);
      page.drawText(safePdfText(`${prj.name}${prj.tech ? ` (${prj.tech})` : ''}`), {
        x: margin,
        y,
        size: 10.5,
        font: fontBold,
        color: rgb(0.08, 0.11, 0.18),
      });
      y -= 14;
      for (const ln of wrapLines(prj.description, 92)) {
        ensureSpace(15);
        page.drawText(ln, {
          x: margin,
          y,
          size: 9.5,
          font: fontRegular,
          color: rgb(0.25, 0.3, 0.38),
        });
        y -= 13;
      }
      y -= 6;
    }
  }

  if (data.skills.length > 0) {
    drawSectionHeading('Skills');
    for (const ln of wrapLines(data.skills.join('  •  '), 90)) {
      ensureSpace(15);
      page.drawText(ln, {
        x: margin,
        y,
        size: 10,
        font: fontRegular,
        color: rgb(0.15, 0.2, 0.28),
      });
      y -= 14;
    }
  }

  const outBytes = await doc.save();
  return new Blob([outBytes.slice()], { type: 'application/pdf' });
}

export const ResumeMakerPage: React.FC = () => {
  const [resume, setResume] = useLocalStorage<ResumeData>('mt_resume_draft_v1', INITIAL_RESUME);
  const [template, setTemplate] = useState<ResumeTemplateId>('modern');
  const [section, setSection] = useState<'personal' | 'experience' | 'education' | 'skills' | 'projects'>('personal');
  const [newSkill, setNewSkill] = useState('');
  const [mobilePreview, setMobilePreview] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const { recordDownload, recordToolVisit } = useAppData();
  const { showToast } = useToast();

  const handleDownloadPdf = async () => {
    setDownloading(true);
    try {
      const pdfBlob = await generateResumePdf(resume, template);
      const safeName = (resume.fullName || 'Resume').replace(/[^a-zA-Z0-9_-]+/g, '_');
      const fileName = `${safeName}_Resume.pdf`;
      downloadBlob(pdfBlob, fileName);
      recordToolVisit('resume-builder', `Exported ${template} template PDF`);
      recordDownload('Resume Maker', fileName, pdfBlob.size, 'PDF');
      showToast('Resume PDF downloaded', 'success');
    } catch {
      showToast('Failed to generate PDF', 'error');
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="no-print">
        <PageHeader
          title="Resume Maker"
          subtitle="Craft an ATS-ready resume with multiple templates, live preview, and instant PDF download."
          backTo="/"
          backLabel="Back to Dashboard"
          badge="Resume Studio"
          rightSlot={
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setMobilePreview((v) => !v)}
                className="xl:hidden inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-navy-800 px-3.5 py-2 text-xs font-semibold"
              >
                <Eye className="h-4 w-4" />
                {mobilePreview ? 'Edit Form' : 'Live Preview'}
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="hidden sm:inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-navy-800 px-3.5 py-2 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-navy-700"
              >
                <Printer className="h-4 w-4" /> Print
              </button>
              <button
                type="button"
                onClick={handleDownloadPdf}
                disabled={downloading}
                className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-brand-purple to-brand-blue px-4 py-2 text-xs sm:text-sm font-semibold text-white shadow-sm hover:opacity-95 disabled:opacity-50"
              >
                <Download className="h-4 w-4" />
                {downloading ? 'Generating PDF...' : 'Download PDF'}
              </button>
            </div>
          }
        />
      </div>

      {/* Template Selector */}
      <div className="no-print flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-navy-850 p-3.5">
        <div className="flex items-center gap-2 text-xs font-bold text-slate-500 dark:text-slate-400">
          <LayoutTemplate className="h-4 w-4 text-brand-purple" />
          Resume Template:
        </div>
        <div className="flex flex-wrap gap-2">
          {[
            { id: 'modern', label: 'Modern Gradient' },
            { id: 'classic', label: 'Executive Classic' },
            { id: 'minimal', label: 'Minimal Tech' },
          ].map((tpl) => (
            <button
              key={tpl.id}
              type="button"
              onClick={() => setTemplate(tpl.id as ResumeTemplateId)}
              className={`rounded-xl px-3.5 py-1.5 text-xs font-semibold transition-all ${
                template === tpl.id
                  ? 'bg-gradient-to-r from-brand-purple to-brand-blue text-white shadow-sm'
                  : 'border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
              }`}
            >
              {tpl.label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Editor Column */}
        <div className={`xl:col-span-6 space-y-4 no-print ${mobilePreview ? 'hidden xl:block' : ''}`}>
          <div className="flex gap-1.5 overflow-x-auto pb-1">
            {[
              { id: 'personal', label: 'Personal', icon: User },
              { id: 'experience', label: 'Experience', icon: Briefcase },
              { id: 'education', label: 'Education', icon: GraduationCap },
              { id: 'skills', label: 'Skills', icon: Wrench },
              { id: 'projects', label: 'Projects', icon: FolderGit2 },
            ].map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setSection(tab.id as typeof section)}
                  className={`inline-flex items-center gap-1.5 shrink-0 rounded-xl px-3.5 py-2 text-xs font-semibold transition-all ${
                    section === tab.id
                      ? 'bg-slate-900 dark:bg-brand-purple text-white'
                      : 'border border-slate-200 dark:border-slate-800 bg-white dark:bg-navy-850 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {tab.label}
                </button>
              );
            })}
          </div>

          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-navy-850 p-5 space-y-4">
            {section === 'personal' && (
              <div className="space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <FormField label="Full Name">
                    <input
                      type="text"
                      value={resume.fullName}
                      onChange={(e) => setResume({ ...resume, fullName: e.target.value })}
                      className={inputClassName}
                    />
                  </FormField>
                  <FormField label="Professional Title">
                    <input
                      type="text"
                      value={resume.title}
                      onChange={(e) => setResume({ ...resume, title: e.target.value })}
                      className={inputClassName}
                    />
                  </FormField>
                  <FormField label="Email">
                    <input
                      type="email"
                      value={resume.email}
                      onChange={(e) => setResume({ ...resume, email: e.target.value })}
                      className={inputClassName}
                    />
                  </FormField>
                  <FormField label="Phone">
                    <input
                      type="text"
                      value={resume.phone}
                      onChange={(e) => setResume({ ...resume, phone: e.target.value })}
                      className={inputClassName}
                    />
                  </FormField>
                  <FormField label="Location">
                    <input
                      type="text"
                      value={resume.location}
                      onChange={(e) => setResume({ ...resume, location: e.target.value })}
                      className={inputClassName}
                    />
                  </FormField>
                  <FormField label="Portfolio / GitHub">
                    <input
                      type="text"
                      value={resume.website}
                      onChange={(e) => setResume({ ...resume, website: e.target.value })}
                      className={inputClassName}
                    />
                  </FormField>
                </div>
                <FormField label="Professional Summary">
                  <textarea
                    rows={4}
                    value={resume.summary}
                    onChange={(e) => setResume({ ...resume, summary: e.target.value })}
                    className={inputClassName}
                  />
                </FormField>
              </div>
            )}

            {section === 'experience' && (
              <div className="space-y-4">
                {resume.experience.map((exp, idx) => (
                  <div
                    key={exp.id}
                    className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-navy-900/60 p-4 space-y-3"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-slate-500">Experience #{idx + 1}</span>
                      <button
                        type="button"
                        onClick={() =>
                          setResume({
                            ...resume,
                            experience: resume.experience.filter((e) => e.id !== exp.id),
                          })
                        }
                        aria-label="Remove experience"
                        className="text-rose-500 hover:bg-rose-500/10 rounded p-1"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <input
                        type="text"
                        placeholder="Role"
                        value={exp.role}
                        onChange={(e) =>
                          setResume({
                            ...resume,
                            experience: resume.experience.map((item) =>
                              item.id === exp.id ? { ...item, role: e.target.value } : item
                            ),
                          })
                        }
                        className={inputClassName}
                      />
                      <input
                        type="text"
                        placeholder="Company"
                        value={exp.company}
                        onChange={(e) =>
                          setResume({
                            ...resume,
                            experience: resume.experience.map((item) =>
                              item.id === exp.id ? { ...item, company: e.target.value } : item
                            ),
                          })
                        }
                        className={inputClassName}
                      />
                    </div>
                    <input
                      type="text"
                      placeholder="Period (e.g. 2022 – Present)"
                      value={exp.period}
                      onChange={(e) =>
                        setResume({
                          ...resume,
                          experience: resume.experience.map((item) =>
                            item.id === exp.id ? { ...item, period: e.target.value } : item
                          ),
                        })
                      }
                      className={inputClassName}
                    />
                    <textarea
                      rows={3}
                      placeholder="Key achievements & impact..."
                      value={exp.summary}
                      onChange={(e) =>
                        setResume({
                          ...resume,
                          experience: resume.experience.map((item) =>
                            item.id === exp.id ? { ...item, summary: e.target.value } : item
                          ),
                        })
                      }
                      className={inputClassName}
                    />
                  </div>
                ))}
                <button
                  type="button"
                  onClick={() =>
                    setResume({
                      ...resume,
                      experience: [
                        ...resume.experience,
                        {
                          id: `exp-${Date.now()}`,
                          company: '',
                          role: '',
                          period: '',
                          summary: '',
                        },
                      ],
                    })
                  }
                  className="inline-flex items-center gap-1.5 rounded-xl border border-dashed border-brand-purple/50 px-4 py-2 text-xs font-semibold text-brand-purple dark:text-violet-300"
                >
                  <Plus className="h-4 w-4" /> Add Experience
                </button>
              </div>
            )}

            {section === 'education' && (
              <div className="space-y-4">
                {resume.education.map((edu, idx) => (
                  <div
                    key={edu.id}
                    className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-navy-900/60 p-4 space-y-3"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-slate-500">Education #{idx + 1}</span>
                      <button
                        type="button"
                        onClick={() =>
                          setResume({
                            ...resume,
                            education: resume.education.filter((e) => e.id !== edu.id),
                          })
                        }
                        aria-label="Remove education"
                        className="text-rose-500 hover:bg-rose-500/10 rounded p-1"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <input
                      type="text"
                      placeholder="Institution / University"
                      value={edu.school}
                      onChange={(e) =>
                        setResume({
                          ...resume,
                          education: resume.education.map((item) =>
                            item.id === edu.id ? { ...item, school: e.target.value } : item
                          ),
                        })
                      }
                      className={inputClassName}
                    />
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <input
                        type="text"
                        placeholder="Degree"
                        value={edu.degree}
                        onChange={(e) =>
                          setResume({
                            ...resume,
                            education: resume.education.map((item) =>
                              item.id === edu.id ? { ...item, degree: e.target.value } : item
                            ),
                          })
                        }
                        className={inputClassName}
                      />
                      <input
                        type="text"
                        placeholder="Years"
                        value={edu.period}
                        onChange={(e) =>
                          setResume({
                            ...resume,
                            education: resume.education.map((item) =>
                              item.id === edu.id ? { ...item, period: e.target.value } : item
                            ),
                          })
                        }
                        className={inputClassName}
                      />
                    </div>
                    <input
                      type="text"
                      placeholder="Honors, GPA, or relevant coursework"
                      value={edu.details}
                      onChange={(e) =>
                        setResume({
                          ...resume,
                          education: resume.education.map((item) =>
                            item.id === edu.id ? { ...item, details: e.target.value } : item
                          ),
                        })
                      }
                      className={inputClassName}
                    />
                  </div>
                ))}
                <button
                  type="button"
                  onClick={() =>
                    setResume({
                      ...resume,
                      education: [
                        ...resume.education,
                        { id: `edu-${Date.now()}`, school: '', degree: '', period: '', details: '' },
                      ],
                    })
                  }
                  className="inline-flex items-center gap-1.5 rounded-xl border border-dashed border-brand-purple/50 px-4 py-2 text-xs font-semibold text-brand-purple dark:text-violet-300"
                >
                  <Plus className="h-4 w-4" /> Add Education
                </button>
              </div>
            )}

            {section === 'skills' && (
              <div className="space-y-4">
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={newSkill}
                    onChange={(e) => setNewSkill(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && newSkill.trim()) {
                        e.preventDefault();
                        setResume({ ...resume, skills: [...resume.skills, newSkill.trim()] });
                        setNewSkill('');
                      }
                    }}
                    placeholder="Add a skill (e.g. Docker)"
                    className={inputClassName}
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (!newSkill.trim()) return;
                      setResume({ ...resume, skills: [...resume.skills, newSkill.trim()] });
                      setNewSkill('');
                    }}
                    className="rounded-xl bg-brand-purple px-4 text-xs font-semibold text-white shrink-0"
                  >
                    Add
                  </button>
                </div>
                <div className="flex flex-wrap gap-2">
                  {resume.skills.map((skill, idx) => (
                    <span
                      key={`${skill}-${idx}`}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-brand-purple/10 dark:bg-brand-purple/25 px-3 py-1.5 text-xs font-semibold text-brand-purple dark:text-violet-200"
                    >
                      {skill}
                      <button
                        type="button"
                        onClick={() =>
                          setResume({
                            ...resume,
                            skills: resume.skills.filter((_, i) => i !== idx),
                          })
                        }
                        aria-label={`Remove ${skill}`}
                        className="hover:text-rose-500"
                      >
                        ×
                      </button>
                    </span>
                  ))}
                </div>
              </div>
            )}

            {section === 'projects' && (
              <div className="space-y-4">
                {resume.projects.map((prj, idx) => (
                  <div
                    key={prj.id}
                    className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-navy-900/60 p-4 space-y-3"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-slate-500">Project #{idx + 1}</span>
                      <button
                        type="button"
                        onClick={() =>
                          setResume({
                            ...resume,
                            projects: resume.projects.filter((p) => p.id !== prj.id),
                          })
                        }
                        aria-label="Remove project"
                        className="text-rose-500 hover:bg-rose-500/10 rounded p-1"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <input
                        type="text"
                        placeholder="Project Name"
                        value={prj.name}
                        onChange={(e) =>
                          setResume({
                            ...resume,
                            projects: resume.projects.map((item) =>
                              item.id === prj.id ? { ...item, name: e.target.value } : item
                            ),
                          })
                        }
                        className={inputClassName}
                      />
                      <input
                        type="text"
                        placeholder="Tech Stack"
                        value={prj.tech}
                        onChange={(e) =>
                          setResume({
                            ...resume,
                            projects: resume.projects.map((item) =>
                              item.id === prj.id ? { ...item, tech: e.target.value } : item
                            ),
                          })
                        }
                        className={inputClassName}
                      />
                    </div>
                    <textarea
                      rows={2}
                      placeholder="Project description"
                      value={prj.description}
                      onChange={(e) =>
                        setResume({
                          ...resume,
                          projects: resume.projects.map((item) =>
                            item.id === prj.id ? { ...item, description: e.target.value } : item
                          ),
                        })
                      }
                      className={inputClassName}
                    />
                  </div>
                ))}
                <button
                  type="button"
                  onClick={() =>
                    setResume({
                      ...resume,
                      projects: [
                        ...resume.projects,
                        { id: `prj-${Date.now()}`, name: '', tech: '', description: '' },
                      ],
                    })
                  }
                  className="inline-flex items-center gap-1.5 rounded-xl border border-dashed border-brand-purple/50 px-4 py-2 text-xs font-semibold text-brand-purple dark:text-violet-300"
                >
                  <Plus className="h-4 w-4" /> Add Project
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Live Resume Preview Paper */}
        <div className={`xl:col-span-6 ${mobilePreview ? 'block' : 'hidden xl:block'}`}>
          <div className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-white text-slate-900 shadow-xl overflow-hidden">
            {/* Header by Template */}
            {template === 'modern' && (
              <div className="bg-gradient-to-r from-brand-purple to-brand-blue px-6 py-6 text-white">
                <h2 className="text-2xl font-extrabold tracking-tight">{resume.fullName || 'Your Name'}</h2>
                <p className="text-sm font-medium text-indigo-100 mt-0.5">{resume.title}</p>
                <p className="text-[11px] text-indigo-100/90 mt-2 flex flex-wrap gap-x-3 gap-y-1">
                  {[resume.email, resume.phone, resume.location, resume.website]
                    .filter(Boolean)
                    .map((c, i) => (
                      <span key={i}>{c}</span>
                    ))}
                </p>
              </div>
            )}

            {template === 'classic' && (
              <div className="border-b-2 border-blue-600 px-6 pt-6 pb-4">
                <h2 className="text-2xl font-extrabold text-slate-900">{resume.fullName || 'Your Name'}</h2>
                <p className="text-sm font-bold text-blue-600 mt-0.5">{resume.title}</p>
                <p className="text-[11px] text-slate-500 mt-1.5">
                  {[resume.email, resume.phone, resume.location, resume.website].filter(Boolean).join(' • ')}
                </p>
              </div>
            )}

            {template === 'minimal' && (
              <div className="border-b border-slate-200 px-6 pt-6 pb-4">
                <h2 className="text-xl font-bold tracking-tight text-slate-900">{resume.fullName || 'Your Name'}</h2>
                <p className="text-xs uppercase tracking-widest text-slate-500 mt-0.5">{resume.title}</p>
                <p className="text-[11px] text-slate-500 mt-2 font-mono">
                  {[resume.email, resume.phone, resume.location, resume.website].filter(Boolean).join(' | ')}
                </p>
              </div>
            )}

            {/* Resume Body */}
            <div className="p-6 space-y-5 text-xs leading-relaxed">
              {resume.summary && (
                <section>
                  <h3 className="text-[11px] font-extrabold uppercase tracking-wider text-brand-purple border-b border-slate-200 pb-1 mb-2">
                    Summary
                  </h3>
                  <p className="text-slate-700">{resume.summary}</p>
                </section>
              )}

              {resume.experience.length > 0 && (
                <section className="space-y-2.5">
                  <h3 className="text-[11px] font-extrabold uppercase tracking-wider text-brand-purple border-b border-slate-200 pb-1">
                    Experience
                  </h3>
                  {resume.experience.map((exp) => (
                    <div key={exp.id}>
                      <div className="flex items-baseline justify-between gap-2">
                        <p className="font-bold text-slate-900">
                          {exp.role || 'Role'} <span className="font-normal text-slate-500">at {exp.company || 'Company'}</span>
                        </p>
                        <span className="text-[11px] text-slate-400 shrink-0">{exp.period}</span>
                      </div>
                      <p className="text-slate-600 mt-0.5">{exp.summary}</p>
                    </div>
                  ))}
                </section>
              )}

              {resume.education.length > 0 && (
                <section className="space-y-2">
                  <h3 className="text-[11px] font-extrabold uppercase tracking-wider text-brand-purple border-b border-slate-200 pb-1">
                    Education
                  </h3>
                  {resume.education.map((edu) => (
                    <div key={edu.id}>
                      <div className="flex items-baseline justify-between gap-2">
                        <p className="font-bold text-slate-900">
                          {edu.degree || 'Degree'} — <span className="font-normal text-slate-600">{edu.school}</span>
                        </p>
                        <span className="text-[11px] text-slate-400 shrink-0">{edu.period}</span>
                      </div>
                      {edu.details && <p className="text-slate-600 mt-0.5">{edu.details}</p>}
                    </div>
                  ))}
                </section>
              )}

              {resume.projects.length > 0 && (
                <section className="space-y-2">
                  <h3 className="text-[11px] font-extrabold uppercase tracking-wider text-brand-purple border-b border-slate-200 pb-1">
                    Projects
                  </h3>
                  {resume.projects.map((prj) => (
                    <div key={prj.id}>
                      <p className="font-bold text-slate-900">
                        {prj.name} {prj.tech && <span className="font-normal text-slate-500">({prj.tech})</span>}
                      </p>
                      <p className="text-slate-600 mt-0.5">{prj.description}</p>
                    </div>
                  ))}
                </section>
              )}

              {resume.skills.length > 0 && (
                <section>
                  <h3 className="text-[11px] font-extrabold uppercase tracking-wider text-brand-purple border-b border-slate-200 pb-1 mb-2">
                    Skills
                  </h3>
                  <div className="flex flex-wrap gap-1.5">
                    {resume.skills.map((s, i) => (
                      <span
                        key={i}
                        className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-700"
                      >
                        {s}
                      </span>
                    ))}
                  </div>
                </section>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
