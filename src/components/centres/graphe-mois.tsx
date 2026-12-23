"use client";

import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { MoisDeConsultation } from "@/lib/api/centres";
import { formatNumber } from "@/lib/format";

/** « 2026-12 » → « déc. » ou « décembre 2026 ». */
function nomDuMois(mois: string, long = false) {
  const [annee, numero] = mois.split("-").map(Number);
  return new Date(annee, numero - 1, 1).toLocaleDateString(
    "fr-FR",
    long ? { month: "long", year: "numeric" } : { month: "short" },
  );
}

/** Consultations des douze derniers mois ; les visiteurs uniques au survol. */
export function GrapheMois({
  mois,
  teinte = "var(--c-teal)",
}: {
  mois: MoisDeConsultation[];
  teinte?: string;
}) {
  return (
    <figure>
      <div className="h-56" aria-hidden>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={mois} margin={{ top: 8, right: 0, bottom: 0, left: -20 }}>
            <XAxis
              dataKey="mois"
              tickFormatter={(valeur: string) => nomDuMois(valeur)}
              tickLine={false}
              axisLine={false}
              tick={{ fontSize: 12, fill: "var(--muted-foreground)" }}
            />
            <YAxis
              allowDecimals={false}
              tickLine={false}
              axisLine={false}
              tick={{ fontSize: 12, fill: "var(--muted-foreground)" }}
            />
            <Tooltip
              cursor={{ fill: "var(--muted)", opacity: 0.6 }}
              content={({ active, payload }) => {
                const ligne = payload?.[0]?.payload as MoisDeConsultation | undefined;
                if (!active || !ligne) return null;
                return (
                  <div className="rounded-xl border bg-popover px-3 py-2 text-sm shadow-lg">
                    <p className="font-semibold">{nomDuMois(ligne.mois, true)}</p>
                    <p>{formatNumber(ligne.consultations)} consultations</p>
                    <p className="text-muted-foreground">
                      {formatNumber(ligne.uniques)} visiteurs uniques
                    </p>
                  </div>
                );
              }}
            />
            <Bar
              dataKey="consultations"
              fill={teinte}
              radius={[4, 4, 0, 0]}
              maxBarSize={36}
              isAnimationActive={false}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>
      {/* Le graphique est muet pour un lecteur d'écran : mêmes chiffres ici. */}
      <table className="sr-only">
        <caption>Consultations par mois</caption>
        <thead>
          <tr>
            <th>Mois</th>
            <th>Consultations</th>
            <th>Visiteurs uniques</th>
          </tr>
        </thead>
        <tbody>
          {mois.map((ligne) => (
            <tr key={ligne.mois}>
              <th>{nomDuMois(ligne.mois, true)}</th>
              <td>{ligne.consultations}</td>
              <td>{ligne.uniques}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
}
