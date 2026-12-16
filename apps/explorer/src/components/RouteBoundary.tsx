import { Component, type ReactNode } from "react";
import { Recovery } from "./Page";

type Props = { address: string; children: ReactNode };
type State = { address: string; failed: boolean };

/** Keep navigation working if one page fails. A query change can also recover
 * the page, without remounting healthy views on each edit to a filter. */
export class RouteBoundary extends Component<Props, State> {
  state = { address: this.props.address, failed: false };

  static getDerivedStateFromProps({ address }: Props, state: State) {
    return state.address === address ? null : { address, failed: false };
  }

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <Recovery title="Page unavailable">This page could not be displayed. Reload it or visit another page.</Recovery>
    );
  }
}
