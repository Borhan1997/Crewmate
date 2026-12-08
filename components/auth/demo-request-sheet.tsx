"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";

import { requestDemoAccount } from "@/actions/demo-request";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { Spinner } from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/components/ui/toast";
import { type DemoRequestInput, demoRequestInsertSchema } from "@/db/schema";

export function DemoRequestSheet() {
  const [open, setOpen] = useState(false);

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger
        className={buttonVariants({
          size: "lg",
          className: "border border-border bg-white text-neutral-950 hover:bg-neutral-100",
        })}
      >
        Request a demo account
      </SheetTrigger>
      <SheetContent className="sm:max-w-md">
        <DemoRequestForm onDone={() => setOpen(false)} />
      </SheetContent>
    </Sheet>
  );
}

function DemoRequestForm({ onDone }: { onDone: () => void }) {
  const form = useForm<DemoRequestInput>({
    resolver: zodResolver(demoRequestInsertSchema),
    defaultValues: { name: "", email: "", role: "recruiter", message: "" },
  });
  const { isSubmitting } = form.formState;

  const onSubmit = form.handleSubmit(async (values) => {
    try {
      await requestDemoAccount(values);
      toast.add({ title: "Request sent. We'll be in touch soon.", type: "success" });
      onDone();
    } catch {
      toast.add({ title: "Could not send your request", type: "error" });
    }
  });

  return (
    <form onSubmit={onSubmit} className="contents">
      <SheetHeader>
        <SheetTitle className="text-2xl">Request a demo account</SheetTitle>
        <SheetDescription className="text-base">
          Tell us a bit about you and we&apos;ll set up a trial account.
        </SheetDescription>
      </SheetHeader>

      <FieldGroup className="px-4">
        <Controller
          name="name"
          control={form.control}
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <FieldLabel htmlFor="demo-name">Name</FieldLabel>
              <Input
                {...field}
                id="demo-name"
                autoComplete="name"
                aria-invalid={fieldState.invalid}
              />
              <FieldError errors={[fieldState.error]} />
            </Field>
          )}
        />

        <Controller
          name="email"
          control={form.control}
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <FieldLabel htmlFor="demo-email">Email</FieldLabel>
              <Input
                {...field}
                id="demo-email"
                type="email"
                autoComplete="email"
                aria-invalid={fieldState.invalid}
              />
              <FieldError errors={[fieldState.error]} />
            </Field>
          )}
        />

        <Controller
          name="role"
          control={form.control}
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <FieldLabel>Role</FieldLabel>
              <RadioGroup value={field.value} onValueChange={field.onChange}>
                <FieldLabel htmlFor="demo-role-recruiter" className="font-normal">
                  <RadioGroupItem id="demo-role-recruiter" value="recruiter" />
                  Recruiter
                </FieldLabel>
                <FieldLabel htmlFor="demo-role-other" className="font-normal">
                  <RadioGroupItem id="demo-role-other" value="other" />
                  Other
                </FieldLabel>
              </RadioGroup>
              <FieldError errors={[fieldState.error]} />
            </Field>
          )}
        />

        <Controller
          name="message"
          control={form.control}
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <FieldLabel htmlFor="demo-message">Message (optional)</FieldLabel>
              <Textarea
                {...field}
                value={field.value ?? ""}
                id="demo-message"
                rows={4}
                aria-invalid={fieldState.invalid}
              />
              <FieldError errors={[fieldState.error]} />
            </Field>
          )}
        />
      </FieldGroup>

      <SheetFooter>
        <Button type="submit" size="lg" disabled={isSubmitting}>
          {isSubmitting && <Spinner data-icon="inline-start" />}
          Send request
        </Button>
        <SheetClose render={<Button type="button" variant="outline" size="lg" />}>
          Cancel
        </SheetClose>
      </SheetFooter>
    </form>
  );
}
