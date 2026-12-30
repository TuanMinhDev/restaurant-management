import { Grid, NumberInput, Select, TextInput, Textarea } from '@mantine/core';
import { useForm } from '@mantine/form';
import {
  PRODUCT_LABELS,
  PRODUCT_LABEL_NAMES,
  type Product,
  type ProductInput,
  productSchema,
} from '@restaurant/shared';
import { zod4Resolver } from 'mantine-form-zod-resolver';
import { FormModal } from '@/components/ui/form-modal';
import { MoneyInput } from '@/components/ui/money-input';
import { useFormMutation } from '@/hooks/use-form-mutation';
import { TimeInput } from '@/components/ui/time-input';
import { menuApi } from '../api/menu.api';
import { menuKeys } from '../api/menu.keys';
import { useCategories } from '../hooks/use-menu';
import { ImageUploadField } from './image-upload-field';
import { OptionGroupsEditor } from './option-groups-editor';

const HALF = { base: 12, xs: 6 };

const toFormValues = (product: Product | null): ProductInput => ({
  categoryId: product?.categoryId ?? null,
  name: product?.name ?? '',
  description: product?.description ?? '',
  imageUrl: product?.imageUrl ?? null,
  basePrice: product?.basePrice ?? 0,
  label: product?.label ?? null,
  status: product?.status ?? 'ACTIVE',
  sortOrder: product?.sortOrder ?? 0,
  availableFrom: product?.availableFrom ?? '',
  availableTo: product?.availableTo ?? '',
  optionGroups:
    product?.optionGroups.map(({ name, minSelect, maxSelect, options }) => ({
      name,
      minSelect,
      maxSelect,
      options: options.map((option) => ({ name: option.name, extraPrice: option.extraPrice })),
    })) ?? [],
});

interface ProductFormModalProps {
  product: Product | null;
  onClose: () => void;
}

export function ProductFormModal({ product, onClose }: ProductFormModalProps) {
  const { data: categories = [] } = useCategories();
  const form = useForm<ProductInput>({ initialValues: toFormValues(product), validate: zod4Resolver(productSchema) });
  const save = useFormMutation(form, {
    mutationFn: (values: ProductInput) =>
      product ? menuApi.updateProduct(product.id, values) : menuApi.createProduct(values),
    invalidateKeys: [menuKeys.all],
    successMessage: 'Đã lưu món',
    onSuccess: onClose,
  });
  const categoryId = form.values.categoryId;
  const savedUrl = product?.imageUrl ?? null;
  const close = () => {
    const { imageUrl } = form.getValues();
    if (imageUrl && imageUrl !== savedUrl) void menuApi.releaseImage(imageUrl);
    onClose();
  };

  return (
    <FormModal
      title={product ? 'Sửa món' : 'Thêm món'}
      size="lg"
      isSubmitting={save.isPending}
      onSubmit={form.onSubmit((values) => save.mutate(values))}
      onClose={close}
    >
      <Grid>
        <Grid.Col span={HALF}>
          <TextInput label="Tên món" {...form.getInputProps('name')} />
        </Grid.Col>
        <Grid.Col span={HALF}>
          <Select
            label="Danh mục"
            data={categories.map(({ id, name }) => ({ value: String(id), label: name }))}
            value={categoryId ? String(categoryId) : null}
            onChange={(value) => form.setFieldValue('categoryId', value ? Number(value) : null)}
            error={form.errors.categoryId && 'Chọn danh mục'}
          />
        </Grid.Col>
        <Grid.Col span={12}>
          <Textarea label="Mô tả" autosize minRows={2} {...form.getInputProps('description')} />
        </Grid.Col>
        <Grid.Col span={12}>
          <ImageUploadField
            value={form.values.imageUrl ?? null}
            savedUrl={savedUrl}
            onChange={(url) => form.setFieldValue('imageUrl', url)}
          />
        </Grid.Col>
        <Grid.Col span={HALF}>
          <MoneyInput label="Giá bán chung" {...form.getInputProps('basePrice')} />
        </Grid.Col>
        <Grid.Col span={HALF}>
          <Select
            label="Nhãn"
            placeholder="Không gắn nhãn"
            clearable
            data={PRODUCT_LABELS.map((value) => ({ value, label: PRODUCT_LABEL_NAMES[value] }))}
            {...form.getInputProps('label')}
          />
        </Grid.Col>
        <Grid.Col span={HALF}>
          <TimeInput
            label="Bán từ giờ"
            description="Bỏ trống nếu bán cả ngày"

            {...form.getInputProps('availableFrom')}
          />
        </Grid.Col>
        <Grid.Col span={HALF}>
          <TimeInput
            label="Đến giờ"
            description="Bỏ trống nếu bán cả ngày"

            {...form.getInputProps('availableTo')}
          />
        </Grid.Col>
        <Grid.Col span={HALF}>
          <Select
            label="Trạng thái"
            allowDeselect={false}
            data={[
              { value: 'ACTIVE', label: 'Đang bán' },
              { value: 'HIDDEN', label: 'Đang ẩn' },
            ]}
            {...form.getInputProps('status')}
          />
        </Grid.Col>
        <Grid.Col span={HALF}>
          <NumberInput label="Thứ tự hiển thị" min={0} allowDecimal={false} {...form.getInputProps('sortOrder')} />
        </Grid.Col>
        <Grid.Col span={12}>
          <OptionGroupsEditor form={form} />
        </Grid.Col>
      </Grid>
    </FormModal>
  );
}
