// FAQを編集するページです（/admin/faqs/〇〇〇）。
// [id] というフォルダ名は「URLのこの部分にFAQの番号が入る」という意味です。
import { notFound } from "next/navigation";
import { requireOwner } from "@/lib/supabase/auth";
import { loadCategories } from "../data";
import { FaqForm } from "../faq-form";

// FAQの番号（UUID）の形をしているかのチェック。形が違えばデータベースに問い合わせずに「見つかりません」にします
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default async function EditFaqPage({ params }: PageProps<"/admin/faqs/[id]">) {
  const { supabase } = await requireOwner();
  const { id } = await params;
  if (!UUID.test(id)) notFound();

  const [{ data: faq }, categories] = await Promise.all([
    supabase.from("faqs").select("category, question, answer").eq("id", id).maybeSingle(),
    loadCategories(supabase),
  ]);
  if (!faq) notFound();

  return (
    <section>
      <h1 className="mb-5 text-xl font-bold">FAQを編集</h1>
      <FaqForm id={id} initial={faq} categories={categories} />
    </section>
  );
}
