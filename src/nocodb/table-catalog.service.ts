import { Injectable } from '@nestjs/common';
import { NocoDBService } from './nocodb.service';
import { TableCatalogItemDto } from './dto/table-catalog-item.dto';
import { isValidTableName } from '../common/validation/table-name';
import { isInternalTable } from './system-tables';

interface TableEntry {
  id: string | number;
  title: string;
  table_name?: string;
}

@Injectable()
export class TableCatalogService {
  constructor(private readonly nocoDBService: NocoDBService) {}

  /**
   * External table names are their exact NocoDB titles, unchanged by the
   * system prefix. Internal tables and names that cannot be used for
   * permissions or data access are omitted.
   */
  async listExternalTables(): Promise<TableCatalogItemDto[]> {
    const prefix = this.nocoDBService.getTablePrefix();
    const tables = await this.nocoDBService.listTables();

    return (
      tables
        .map((table) => this.normalizeTableMeta(table))
        .filter((table): table is TableEntry => table !== null)
        .filter((table) => !isInternalTable(table, prefix))
        .map((table) => ({
          id: String(table.id),
          tableName: table.title,
          title: table.title,
        }))
        // same rule as table permissions and the data API
        .filter((table) => isValidTableName(table.tableName))
    );
  }

  private normalizeTableMeta(input: unknown): TableEntry | null {
    if (!input || typeof input !== 'object') {
      return null;
    }

    const table = input as Partial<TableEntry>;

    if (
      (typeof table.id !== 'string' && typeof table.id !== 'number') ||
      typeof table.title !== 'string'
    ) {
      return null;
    }

    return {
      id: table.id,
      title: table.title,
      ...(typeof table.table_name === 'string'
        ? { table_name: table.table_name }
        : {}),
    };
  }
}
