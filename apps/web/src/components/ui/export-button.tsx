import { Button } from '@mantine/core';
import { IconDownload } from '@tabler/icons-react';
import { useApiMutation } from '@/hooks/use-api-mutation';

interface ExportButtonProps {
  label?: string;
  onExport: () => Promise<void>;
}

export function ExportButton({ label = 'Tải Excel', onExport }: ExportButtonProps) {
  const exportFile = useApiMutation({ mutationFn: onExport });
  return (
    <Button
      variant="default"
      leftSection={<IconDownload size={16} />}
      loading={exportFile.isPending}
      onClick={() => exportFile.mutate()}
    >
      {label}
    </Button>
  );
}
