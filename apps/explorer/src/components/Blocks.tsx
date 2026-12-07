import { Fragment } from "react";
import type { Block } from "../data/sow";
import { Table } from "./Table";

export function Blocks({ blocks }: { blocks: Block[] }) {
  return (
    <>
      {blocks.map((block, index) => {
        switch (block.kind) {
          case "heading":
            return block.level === 1 ? (
              <h1 key={index}>{block.text}</h1>
            ) : (
              <h2 key={index} data-reveal>
                {block.text}
              </h2>
            );
          case "paragraph":
            return (
              <p key={index}>
                {block.lines.map((line, n) => (
                  <Fragment key={n}>
                    {n > 0 && <br />}
                    {line}
                  </Fragment>
                ))}
              </p>
            );
          case "list":
            return (
              <ul key={index}>
                {block.items.map((item, n) => (
                  <li key={n}>{item}</li>
                ))}
              </ul>
            );
          case "table":
            return (
              <Table key={index}>
                <thead>
                  <tr>
                    {block.header.map((cell, n) => (
                      <th scope="col" key={n} align={block.align[n]}>
                        {cell}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {block.rows.map((row, r) => (
                    <tr key={r}>
                      {row.map((cell, n) => (
                        <td key={n} align={block.align[n]}>
                          {cell}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </Table>
            );
        }
      })}
    </>
  );
}
