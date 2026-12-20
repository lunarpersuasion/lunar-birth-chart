import { useId, useState, type FormEvent } from "react";

import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { birthInputSchema, type BirthInput } from "@/lib/astro/birth-input";

const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

export type FormErrors = Partial<
  Record<"name" | "date" | "time" | "city" | "region" | "country" | "form", string>
>;

function toInt(text: string): number | null {
  return /^\d+$/.test(text.trim()) ? Number(text.trim()) : null;
}

function FieldError({ id, message }: { id: string; message: string | undefined }) {
  if (!message) return null;
  return (
    <p id={id} role="alert" className="mt-1.5 text-sm text-destructive">
      {message}
    </p>
  );
}

export function BirthForm({
  onSubmit,
  pending,
  serverErrors,
}: {
  onSubmit: (input: BirthInput) => void;
  pending: boolean;
  serverErrors: FormErrors;
}) {
  const uid = useId();
  const [name, setName] = useState("");
  const [month, setMonth] = useState("");
  const [day, setDay] = useState("");
  const [year, setYear] = useState("");
  const [hour, setHour] = useState("");
  const [minute, setMinute] = useState("");
  const [meridiem, setMeridiem] = useState("");
  const [timeUnknown, setTimeUnknown] = useState(false);
  const [city, setCity] = useState("");
  const [region, setRegion] = useState("");
  const [country, setCountry] = useState("");
  const [localErrors, setLocalErrors] = useState<FormErrors | null>(null);

  const errors: FormErrors = localErrors ?? serverErrors;

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const found: FormErrors = {};

    const m = toInt(month);
    const d = toInt(day);
    const y = toInt(year);
    if (m === null || d === null || y === null) {
      found.date = "Enter the full date of birth: month, day and four-digit year.";
    }

    let time: BirthInput["time"] = null;
    if (!timeUnknown) {
      const h = toInt(hour);
      const min = toInt(minute);
      if (hour.trim() === "" && minute.trim() === "" && meridiem === "") {
        found.time = "Enter the birth time, or tick the box below if it is unknown.";
      } else if (h === null || min === null || meridiem === "") {
        found.time = "The birth time is incomplete. Add the hour, the minutes and AM or PM.";
      } else if (h < 1 || h > 12 || min > 59) {
        found.time = "Use an hour from 1 to 12 and minutes from 00 to 59.";
      } else {
        time = { hour: (h % 12) + (meridiem === "PM" ? 12 : 0), minute: min };
      }
    }

    if (city.trim() === "") found.city = "Enter the birth city.";
    if (region.trim() === "") found.region = "Enter the birth state or region.";
    if (country.trim() === "") found.country = "Enter the birth country.";

    if (Object.keys(found).length === 0 && m !== null && d !== null && y !== null) {
      const parsed = birthInputSchema.safeParse({
        name, year: y, month: m, day: d, time, city, region, country,
      });
      if (parsed.success) {
        setLocalErrors(null);
        onSubmit(parsed.data);
        return;
      }
      for (const issue of parsed.error.issues) {
        const key = issue.path[0];
        if (key === "year" || key === "month" || key === "day") found.date ??= issue.message;
        else if (key === "time") found.time ??= "Check the birth time.";
        else if (key === "name" || key === "city" || key === "region" || key === "country")
          found[key] ??= issue.message;
      }
    }
    setLocalErrors(found);
  }

  const clear = () => setLocalErrors(null);
  const id = (s: string) => `${uid}-${s}`;

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-7">
      <div>
        <Label htmlFor={id("name")}>
          Name <span className="font-normal text-muted-foreground">(optional)</span>
        </Label>
        <Input
          id={id("name")}
          className="mt-2"
          value={name}
          maxLength={100}
          autoComplete="off"
          onChange={(e) => setName(e.target.value)}
        />
        <FieldError id={id("name-err")} message={errors.name} />
      </div>

      <fieldset aria-describedby={errors.date ? id("date-err") : undefined}>
        <legend className="text-sm font-medium">Date of birth</legend>
        <div className="mt-2 grid grid-cols-[minmax(0,1.6fr)_minmax(0,0.8fr)_minmax(0,1fr)] gap-3">
          <Select
            value={month}
            onValueChange={(v) => {
              setMonth(v);
              clear();
            }}
          >
            <SelectTrigger aria-label="Month" className="w-full">
              <SelectValue placeholder="Month" />
            </SelectTrigger>
            <SelectContent>
              {MONTHS.map((label, i) => (
                <SelectItem key={label} value={String(i + 1)}>
                  {label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Input
            aria-label="Day"
            placeholder="Day"
            inputMode="numeric"
            maxLength={2}
            value={day}
            onChange={(e) => {
              setDay(e.target.value);
              clear();
            }}
          />
          <Input
            aria-label="Year"
            placeholder="Year"
            inputMode="numeric"
            maxLength={4}
            value={year}
            onChange={(e) => {
              setYear(e.target.value);
              clear();
            }}
          />
        </div>
        <FieldError id={id("date-err")} message={errors.date} />
      </fieldset>

      <fieldset aria-describedby={errors.time ? id("time-err") : undefined}>
        <legend className="text-sm font-medium">Exact time of birth</legend>
        <div className="mt-2 grid grid-cols-3 gap-3">
          <Input
            aria-label="Hour"
            placeholder="Hour"
            inputMode="numeric"
            maxLength={2}
            disabled={timeUnknown}
            value={hour}
            onChange={(e) => {
              setHour(e.target.value);
              clear();
            }}
          />
          <Input
            aria-label="Minutes"
            placeholder="Minutes"
            inputMode="numeric"
            maxLength={2}
            disabled={timeUnknown}
            value={minute}
            onChange={(e) => {
              setMinute(e.target.value);
              clear();
            }}
          />
          <Select
            value={meridiem}
            disabled={timeUnknown}
            onValueChange={(v) => {
              setMeridiem(v);
              clear();
            }}
          >
            <SelectTrigger aria-label="AM or PM" className="w-full">
              <SelectValue placeholder="AM / PM" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="AM">AM</SelectItem>
              <SelectItem value="PM">PM</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <FieldError id={id("time-err")} message={errors.time} />
        <div className="mt-3 flex items-start gap-2.5">
          <Checkbox
            id={id("unknown")}
            className="mt-0.5"
            checked={timeUnknown}
            onCheckedChange={(v) => {
              setTimeUnknown(v === true);
              clear();
            }}
          />
          <Label htmlFor={id("unknown")} className="font-normal leading-snug">
            I don't know the exact birth time
          </Label>
        </div>
        {timeUnknown ? (
          <p className="mt-3 border-l-2 border-gold bg-gold-soft px-3 py-2 text-sm leading-relaxed">
            Without a birth time the Ascendant and houses cannot be determined, so they will be
            left out. Planet positions are given for midday on the birth date; the Moon, its
            nakshatra and the Dasha dates may differ from the true chart.
          </p>
        ) : null}
      </fieldset>

      <div className="grid gap-5 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <Label htmlFor={id("city")}>Birth city</Label>
          <Input
            id={id("city")}
            className="mt-2"
            value={city}
            maxLength={120}
            aria-invalid={errors.city ? true : undefined}
            onChange={(e) => {
              setCity(e.target.value);
              clear();
            }}
          />
          <FieldError id={id("city-err")} message={errors.city} />
        </div>
        <div>
          <Label htmlFor={id("region")}>Birth state or region</Label>
          <Input
            id={id("region")}
            className="mt-2"
            value={region}
            maxLength={120}
            aria-invalid={errors.region ? true : undefined}
            onChange={(e) => {
              setRegion(e.target.value);
              clear();
            }}
          />
          <FieldError id={id("region-err")} message={errors.region} />
        </div>
        <div>
          <Label htmlFor={id("country")}>Birth country</Label>
          <Input
            id={id("country")}
            className="mt-2"
            value={country}
            maxLength={120}
            aria-invalid={errors.country ? true : undefined}
            onChange={(e) => {
              setCountry(e.target.value);
              clear();
            }}
          />
          <FieldError id={id("country-err")} message={errors.country} />
        </div>
      </div>

      <FieldError id={id("form-err")} message={errors.form} />

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <Button type="submit" size="lg" disabled={pending} className="tracking-wide">
          {pending ? "Preparing chart…" : "Generate birth chart"}
        </Button>
        <p className="text-sm text-muted-foreground">
          Your birth details are used only to prepare this chart and are not saved.
        </p>
      </div>
    </form>
  );
}
