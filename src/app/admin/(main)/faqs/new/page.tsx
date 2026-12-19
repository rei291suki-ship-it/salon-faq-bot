// FAQを新しく追加するページです（/admin/faqs/new）。
import { requireOwner } from "@/lib/supabase/auth";
import { loadCategories } from "../data";
import { FaqForm } from "../faq-form";

export default async function NewFaqPage() {
  const { supabase } = await requireOwner();
  const categories = await loadCategories(supabase);

  return (
    <section>
      <h1 className="mb-5 text-xl font-bold">FAQを追加</h1>
      <FaqForm initial={{ category: "", question: "", answer: "" }} categories={categories} />
    </section>
  );
}
