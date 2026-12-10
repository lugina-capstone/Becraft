"use client";

import * as React from "react";
import { SparklesIcon } from "lucide-react";

import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";

import type {
  NgramMode,
  TechnostressAnalyzeResponse,
  TopNgramItem,
} from "./technostress-data";
import { TopPhrasesChart } from "./top-phrases-chart";
import { WordCloudImageCard } from "./wordcloud-image-card";

const NGRAM_LABELS: Record<NgramMode, string> = {
  both: "Semua (Kata & Frasa)",
  bigram: "Frasa 2 Kata Saja",
  unigram: "Kata Tunggal Saja",
};

const MAX_WORDS_OPTIONS = ["20", "40", "60", "80", "100", "120"] as const;

const StopwordsInput = React.memo(function StopwordsInput({
  initialValue,
  onDebouncedChange,
}: {
  initialValue: string;
  onDebouncedChange: (value: string) => void;
}) {
  const [draft, setDraft] = React.useState(initialValue);
  const timerRef = React.useRef<number | null>(null);

  React.useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const next = e.target.value;
    setDraft(next);
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
    }
    timerRef.current = window.setTimeout(() => {
      onDebouncedChange(next);
    }, 500);
  };

  return (
    <Input
      id="technostress-stopwords"
      className="bg-card"
      placeholder="contoh: aplikasi, sistem, belajar"
      value={draft}
      onChange={handleChange}
    />
  );
});

export interface TechnostressWordcloudSectionProps {
  canRenderWordcloud: boolean;
  ngramMode: NgramMode;
  onNgramModeChange: (mode: NgramMode) => void;
  maxWords: number;
  onMaxWordsChange: (limit: number) => void;
  customStopwords: string;
  onStopwordsCommit: (value: string) => void;
  isUpdatingWordcloud: boolean;
  wordclouds: TechnostressAnalyzeResponse["wordclouds"];
  total: number;
  highCount: number;
  medCount: number;
  lowCount: number;
  highNgrams: TopNgramItem[];
  mediumNgrams: TopNgramItem[];
  lowNgrams: TopNgramItem[];
  className?: string;
}

export function TechnostressWordcloudSection({
  canRenderWordcloud,
  ngramMode,
  onNgramModeChange,
  maxWords,
  onMaxWordsChange,
  customStopwords,
  onStopwordsCommit,
  isUpdatingWordcloud,
  wordclouds,
  total,
  highCount,
  medCount,
  lowCount,
  highNgrams,
  mediumNgrams,
  lowNgrams,
  className,
}: TechnostressWordcloudSectionProps) {
  return (
    <Card className={cn(className)}>
      <CardHeader>
        <div className="flex items-center gap-2">
          <SparklesIcon
            aria-hidden="true"
            className="size-4.5 text-primary-500"
          />
          <CardTitle>
            2. Visualisasi Word Cloud Komparatif &amp; Top Frasa
          </CardTitle>
        </div>
        <CardDescription>
          Ekstraksi narasi esai siswa untuk membandingkan kata kunci kendala
          pada kelompok stres tinggi, sedang, rendah, serta keseluruhan
          responden.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-6">
        {!canRenderWordcloud ? (
          <Alert
            filled
            tone="warning"
            title="Visualisasi word cloud tidak tersedia"
          >
            Kolom teks esai (<code>[Q][Essay]</code>) tidak ditemukan pada data
            survei.
          </Alert>
        ) : (
          <>
            <div className="grid grid-cols-1 gap-4 rounded-xl border border-border bg-muted/40 p-4 md:grid-cols-3">
              <div className="flex flex-col gap-1.5">
                <Label>Tampilan Kata &amp; Frasa</Label>
                <Select
                  value={ngramMode}
                  onValueChange={(val) => {
                    if (val) onNgramModeChange(val as NgramMode);
                  }}
                >
                  <SelectTrigger className="w-full bg-card">
                    <SelectValue>{NGRAM_LABELS[ngramMode]}</SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="both">{NGRAM_LABELS.both}</SelectItem>
                    <SelectItem value="bigram">
                      {NGRAM_LABELS.bigram}
                    </SelectItem>
                    <SelectItem value="unigram">
                      {NGRAM_LABELS.unigram}
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="flex flex-col gap-1.5">
                <Label>Maksimal Kata/Frasa</Label>
                <Select
                  value={String(maxWords)}
                  onValueChange={(val) => {
                    if (val) onMaxWordsChange(Number(val));
                  }}
                >
                  <SelectTrigger className="w-full bg-card">
                    <SelectValue>{maxWords} kata/frasa</SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    {MAX_WORDS_OPTIONS.map((opt) => (
                      <SelectItem key={opt} value={opt}>
                        {opt} kata/frasa
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="flex flex-col gap-1.5">
                <Label htmlFor="technostress-stopwords">
                  Stopword Tambahan
                </Label>
                <StopwordsInput
                  initialValue={customStopwords}
                  onDebouncedChange={onStopwordsCommit}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
              <WordCloudImageCard
                title="Kelompok Technostress Tinggi (Keluhan & Kendala Utama)"
                src={wordclouds.Tinggi}
                isLoading={isUpdatingWordcloud}
                headerClass="border-danger-500 bg-danger-50"
                titleClass="text-danger-700"
                badgeTone="danger"
                badgeLabel={`${highCount} siswa`}
              />
              <WordCloudImageCard
                title="Kelompok Technostress Sedang (Adaptasi & Kendala Ringan)"
                src={wordclouds.Sedang}
                isLoading={isUpdatingWordcloud}
                headerClass="border-primary-500 bg-primary-50"
                titleClass="text-primary-700"
                badgeTone="primary"
                badgeLabel={`${medCount} siswa`}
              />
              <WordCloudImageCard
                title="Kelompok Technostress Rendah (Kepuasan & Kemudahan)"
                src={wordclouds.Rendah}
                isLoading={isUpdatingWordcloud}
                headerClass="border-success-500 bg-success-50"
                titleClass="text-success-700"
                badgeTone="success"
                badgeLabel={`${lowCount} siswa`}
              />
              <WordCloudImageCard
                title="Semua Responden (Gabungan Kata Kunci)"
                src={wordclouds.Semua}
                isLoading={isUpdatingWordcloud}
                headerClass="border-border bg-muted"
                titleClass="text-foreground"
                badgeTone="neutral"
                badgeLabel={`${total} siswa`}
              />
            </div>

            <div className="flex flex-col gap-4 border-t border-border pt-5">
              <h3 className="text-h3 text-foreground">
                Top 10 Frasa / Kata Kunci Paling Sering Muncul
              </h3>
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
                <div className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-body-strong text-foreground">
                      Top Frasa Stres Tinggi
                    </span>
                    <Badge filled tone="danger" size="sm">
                      Keluhan
                    </Badge>
                  </div>
                  <TopPhrasesChart
                    items={highNgrams}
                    barClass="bg-danger-500"
                    emptyLabel="Belum ada frasa pada kelompok stres tinggi."
                  />
                </div>

                <div className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-body-strong text-foreground">
                      Top Frasa Stres Sedang
                    </span>
                    <Badge filled tone="primary" size="sm">
                      Adaptasi
                    </Badge>
                  </div>
                  <TopPhrasesChart
                    items={mediumNgrams}
                    barClass="bg-primary-500"
                    emptyLabel="Belum ada frasa pada kelompok stres sedang."
                  />
                </div>

                <div className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-body-strong text-foreground">
                      Top Frasa Stres Rendah
                    </span>
                    <Badge filled tone="success" size="sm">
                      Positif
                    </Badge>
                  </div>
                  <TopPhrasesChart
                    items={lowNgrams}
                    barClass="bg-success-500"
                    emptyLabel="Belum ada frasa pada kelompok stres rendah."
                  />
                </div>
              </div>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}
